import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateSongRequestDto } from './dto/create-song-request.dto';
import { SongRequestStatus } from '@prisma/client';
import { ChatGateway } from '../chat/chat.gateway';

@Injectable()
export class SongRequestsService {
  constructor(
    private prisma: PrismaService,
    private chatGateway: ChatGateway,
  ) {}

  async create(broadcastId: string, userId: string, dto: CreateSongRequestDto) {
    const broadcast = await this.prisma.broadcast.findUnique({
      where: { id: broadcastId },
    });

    if (!broadcast) {
      throw new NotFoundException('Broadcast not found');
    }

    if (broadcast.status !== 'LIVE') {
      throw new BadRequestException('Song requests are only accepted during live broadcasts');
    }

    // Rate limit: max 3 pending requests per user per broadcast
    const pendingCount = await this.prisma.songRequest.count({
      where: {
        broadcastId,
        userId,
        status: SongRequestStatus.PENDING,
      },
    });

    if (pendingCount >= 3) {
      throw new BadRequestException('You already have 3 pending song requests for this broadcast');
    }

    const request = await this.prisma.songRequest.create({
      data: {
        broadcastId,
        userId,
        songTitle: dto.songTitle,
        songArtist: dto.songArtist,
        link: dto.link,
        status: SongRequestStatus.PENDING,
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            displayName: true,
          },
        },
      },
    });

    this.chatGateway.emitSongRequest(broadcastId, 'song_request:new', request);

    return request;
  }

  async findByBroadcast(broadcastId: string, page = 1, limit = 50) {
    const skip = (page - 1) * limit;

    const [requests, total] = await Promise.all([
      this.prisma.songRequest.findMany({
        where: { broadcastId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              displayName: true,
            },
          },
        },
      }),
      this.prisma.songRequest.count({ where: { broadcastId } }),
    ]);

    return {
      requests,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async updateStatus(
    id: string,
    userId: string,
    status: SongRequestStatus,
    isAdmin = false,
  ) {
    const request = await this.prisma.songRequest.findUnique({
      where: { id },
      include: {
        broadcast: {
          include: { artistProfile: true },
        },
      },
    });

    if (!request) {
      throw new NotFoundException('Song request not found');
    }

    if (!isAdmin && request.broadcast.artistProfile.userId !== userId) {
      throw new ForbiddenException('Not authorized to update this request');
    }

    const updated = await this.prisma.songRequest.update({
      where: { id },
      data: { status },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            displayName: true,
          },
        },
      },
    });

    this.chatGateway.emitSongRequest(
      request.broadcastId,
      'song_request:update',
      updated,
    );

    return updated;
  }
}
