import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateBroadcastDto } from './dto/create-broadcast.dto';
import { UpdateBroadcastDto } from './dto/update-broadcast.dto';
import { BroadcastStatus } from '@prisma/client';

@Injectable()
export class BroadcastsService {
  private readonly logger = new Logger(BroadcastsService.name);

  constructor(private prisma: PrismaService) {}

  async create(userId: string, dto: CreateBroadcastDto) {
    const artist = await this.prisma.artistProfile.findUnique({
      where: { userId },
      include: { streamCredential: true },
    });

    if (!artist) {
      throw new ForbiddenException('Only registered artists can create broadcasts');
    }

    // Check if artist already has an active or ready broadcast
    const activeBroadcast = await this.prisma.broadcast.findFirst({
      where: {
        artistProfileId: artist.id,
        status: { in: [BroadcastStatus.READY, BroadcastStatus.LIVE] },
      },
    });

    if (activeBroadcast) {
      throw new BadRequestException('You already have an active or ready broadcast session');
    }

    const broadcast = await this.prisma.broadcast.create({
      data: {
        title: dto.title,
        description: dto.description,
        genre: dto.genre || (artist.genres[0] || 'Electronic'),
        coverImage: dto.coverImage || artist.coverImage,
        status: BroadcastStatus.CREATED,
        streamPath: artist.slug,
        artistProfileId: artist.id,
      },
      include: {
        artistProfile: true,
      },
    });

    return broadcast;
  }

  async findAll(status?: BroadcastStatus, genre?: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const where: any = {};

    if (status) {
      where.status = status;
    }
    if (genre) {
      where.genre = genre;
    }

    const [broadcasts, total] = await Promise.all([
      this.prisma.broadcast.findMany({
        where,
        skip,
        take: limit,
        orderBy: status === BroadcastStatus.LIVE ? { listenerCount: 'desc' } : { createdAt: 'desc' },
        include: {
          artistProfile: {
            select: {
              id: true,
              slug: true,
              displayName: true,
              avatar: true,
              genres: true,
            },
          },
        },
      }),
      this.prisma.broadcast.count({ where }),
    ]);

    const hlsBase = process.env.MEDIAMTX_HLS_URL || 'http://localhost:8888';

    const enriched = broadcasts.map((b) => ({
      ...b,
      hlsUrl: b.status === BroadcastStatus.LIVE ? `${hlsBase}/${b.streamPath}/index.m3u8` : null,
    }));

    return {
      broadcasts: enriched,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findLive() {
    return this.findAll(BroadcastStatus.LIVE, undefined, 1, 50);
  }

  async findById(id: string) {
    const broadcast = await this.prisma.broadcast.findUnique({
      where: { id },
      include: {
        artistProfile: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                displayName: true,
              },
            },
          },
        },
        analytics: true,
      },
    });

    if (!broadcast) {
      throw new NotFoundException('Broadcast not found');
    }

    const hlsBase = process.env.MEDIAMTX_HLS_URL || 'http://localhost:8888';

    return {
      ...broadcast,
      hlsUrl: broadcast.status === BroadcastStatus.LIVE ? `${hlsBase}/${broadcast.streamPath}/index.m3u8` : null,
    };
  }

  async update(id: string, userId: string, dto: UpdateBroadcastDto) {
    const broadcast = await this.findById(id);
    if (broadcast.artistProfile.userId !== userId) {
      throw new ForbiddenException('Not authorized to update this broadcast');
    }

    return this.prisma.broadcast.update({
      where: { id },
      data: dto,
    });
  }

  async markReady(id: string, userId: string) {
    const broadcast = await this.findById(id);
    if (broadcast.artistProfile.userId !== userId) {
      throw new ForbiddenException('Not authorized to manage this broadcast');
    }

    if (broadcast.status !== BroadcastStatus.CREATED) {
      throw new BadRequestException(`Cannot mark READY from status ${broadcast.status}`);
    }

    return this.prisma.broadcast.update({
      where: { id },
      data: { status: BroadcastStatus.READY },
    });
  }

  async markLive(streamPath: string) {
    const broadcast = await this.prisma.broadcast.findFirst({
      where: {
        streamPath,
        status: { in: [BroadcastStatus.READY, BroadcastStatus.CREATED] },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!broadcast) {
      this.logger.warn(`No pending broadcast found for stream path ${streamPath}`);
      return null;
    }

    const updated = await this.prisma.broadcast.update({
      where: { id: broadcast.id },
      data: {
        status: BroadcastStatus.LIVE,
        startedAt: new Date(),
      },
    });

    this.logger.log(`Broadcast ${updated.id} (${updated.title}) is now LIVE`);
    return updated;
  }

  async endBroadcast(id: string, userId: string, isAdmin = false) {
    const broadcast = await this.findById(id);

    if (!isAdmin && broadcast.artistProfile.userId !== userId) {
      throw new ForbiddenException('Not authorized to end this broadcast');
    }

    if (broadcast.status === BroadcastStatus.ENDED) {
      return broadcast;
    }

    const endedAt = new Date();
    const duration = broadcast.startedAt
      ? Math.floor((endedAt.getTime() - new Date(broadcast.startedAt).getTime()) / 1000)
      : 0;

    const updated = await this.prisma.broadcast.update({
      where: { id },
      data: {
        status: BroadcastStatus.ENDED,
        endedAt,
        listenerCount: 0,
      },
    });

    // Create or update analytics
    await this.prisma.broadcastAnalytics.upsert({
      where: { broadcastId: id },
      create: {
        broadcastId: id,
        totalDuration: duration,
        peakConcurrent: broadcast.peakListenerCount,
      },
      update: {
        totalDuration: duration,
        peakConcurrent: broadcast.peakListenerCount,
      },
    });

    return updated;
  }

  async endBroadcastByPath(streamPath: string) {
    const broadcast = await this.prisma.broadcast.findFirst({
      where: {
        streamPath,
        status: BroadcastStatus.LIVE,
      },
    });

    if (broadcast) {
      return this.endBroadcast(broadcast.id, '', true);
    }
    return null;
  }

  async getStats(id: string, userId: string) {
    const broadcast = await this.findById(id);
    if (broadcast.artistProfile.userId !== userId) {
      throw new ForbiddenException('Not authorized');
    }

    const [messagesCount, requestsCount, listenersCount] = await Promise.all([
      this.prisma.chatMessage.count({ where: { broadcastId: id } }),
      this.prisma.songRequest.count({ where: { broadcastId: id } }),
      this.prisma.listenerSession.count({ where: { broadcastId: id } }),
    ]);

    return {
      broadcastId: id,
      listenerCount: broadcast.listenerCount,
      peakListenerCount: broadcast.peakListenerCount,
      totalMessages: messagesCount,
      totalSongRequests: requestsCount,
      totalSessions: listenersCount,
      status: broadcast.status,
      startedAt: broadcast.startedAt,
      endedAt: broadcast.endedAt,
    };
  }
}
