import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { BroadcastsService } from '../broadcasts/broadcasts.service';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';

@Injectable()
export class StreamingService {
  private readonly logger = new Logger(StreamingService.name);

  constructor(
    private prisma: PrismaService,
    private broadcastsService: BroadcastsService,
  ) {}

  async getCredentialsInfo(userId: string) {
    const artist = await this.prisma.artistProfile.findUnique({
      where: { userId },
      include: { streamCredential: true },
    });

    if (!artist) {
      throw new ForbiddenException('Artist profile required');
    }

    const rtmpBase = process.env.MEDIAMTX_RTMP_URL || 'rtmp://localhost:1935';

    return {
      artistSlug: artist.slug,
      streamPath: artist.streamCredential?.streamPath || artist.slug,
      rtmpUrl: `${rtmpBase}`,
      streamPathFull: `${rtmpBase}/${artist.slug}`,
      hasActiveKey: !!artist.streamCredential?.isActive,
      createdAt: artist.streamCredential?.createdAt,
    };
  }

  async generateOrRotateKey(userId: string) {
    const artist = await this.prisma.artistProfile.findUnique({
      where: { userId },
      include: { streamCredential: true },
    });

    if (!artist) {
      throw new ForbiddenException('Artist profile required');
    }

    // Generate cryptographically secure random key
    const rawKey = `live_${crypto.randomBytes(16).toString('hex')}`;
    const salt = await bcrypt.genSalt(10);
    const streamKeyHash = await bcrypt.hash(rawKey, salt);

    await this.prisma.streamCredential.upsert({
      where: { artistProfileId: artist.id },
      create: {
        artistProfileId: artist.id,
        streamPath: artist.slug,
        streamKeyHash,
        isActive: true,
      },
      update: {
        streamKeyHash,
        isActive: true,
      },
    });

    const rtmpBase = process.env.MEDIAMTX_RTMP_URL || 'rtmp://localhost:1935';

    // The raw key is returned ONLY once here
    return {
      streamKey: rawKey,
      streamPath: artist.slug,
      rtmpServer: rtmpBase,
      obsServer: rtmpBase,
      obsStreamKey: rawKey,
      message: 'Store this stream key securely. It will not be shown again.',
    };
  }

  async revokeKey(userId: string) {
    const artist = await this.prisma.artistProfile.findUnique({
      where: { userId },
    });

    if (!artist) {
      throw new ForbiddenException('Artist profile required');
    }

    await this.prisma.streamCredential.updateMany({
      where: { artistProfileId: artist.id },
      data: { isActive: false },
    });

    return { success: true, message: 'Stream key revoked' };
  }

  // MediaMTX Auth / Publish Webhook
  async handlePublishWebhook(path: string, query?: string) {
    this.logger.log(`MediaMTX Publish Webhook: path=${path}, query=${query}`);

    // Parse stream key from query or path
    // Example: query="key=live_..."
    let streamKey = '';
    if (query) {
      const params = new URLSearchParams(query);
      streamKey = params.get('key') || params.get('user') || '';
    }

    const cleanPath = path.replace(/^live\//, '').replace(/^\//, '');

    const credential = await this.prisma.streamCredential.findFirst({
      where: {
        streamPath: cleanPath,
        isActive: true,
      },
      include: {
        artistProfile: true,
      },
    });

    if (!credential) {
      this.logger.warn(`Publish rejected: No active credential for path ${cleanPath}`);
      throw new UnauthorizedException('Invalid stream path');
    }

    // If stream key was provided, verify it
    if (streamKey) {
      const isValid = await bcrypt.compare(streamKey, credential.streamKeyHash);
      if (!isValid) {
        this.logger.warn(`Publish rejected: Stream key mismatch for ${cleanPath}`);
        throw new UnauthorizedException('Invalid stream key');
      }
    }

    // Transition pending broadcast to LIVE
    await this.broadcastsService.markLive(cleanPath);

    return { status: 'OK', path: cleanPath };
  }

  async handleUnpublishWebhook(path: string) {
    this.logger.log(`MediaMTX Unpublish Webhook: path=${path}`);
    const cleanPath = path.replace(/^live\//, '').replace(/^\//, '');
    await this.broadcastsService.endBroadcastByPath(cleanPath);
    return { status: 'OK' };
  }

  async getMediaServerHealth() {
    const apiUrl = process.env.MEDIAMTX_API_URL || 'http://localhost:9997';
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000);

      const res = await fetch(`${apiUrl}/v3/paths/list`, {
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        return {
          status: 'ok',
          activePathsCount: data.items?.length || 0,
          paths: data.items || [],
        };
      }
      return { status: 'degraded', error: `Status ${res.status}` };
    } catch (e: any) {
      return { status: 'down', error: e.message };
    }
  }
}
