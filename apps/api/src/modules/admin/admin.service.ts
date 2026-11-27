import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { AccountStatus, UserRole, BroadcastStatus, ReportStatus } from '@prisma/client';

@Injectable()
export class AdminService {
  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
  ) {}

  async getDashboardOverview() {
    const [
      totalUsers,
      totalArtists,
      liveBroadcasts,
      totalBroadcasts,
      pendingReports,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.artistProfile.count(),
      this.prisma.broadcast.count({ where: { status: BroadcastStatus.LIVE } }),
      this.prisma.broadcast.count(),
      this.prisma.moderationReport.count({ where: { status: ReportStatus.PENDING } }),
    ]);

    // Calculate active listeners from all live broadcasts
    const activeBroadcasts = await this.prisma.broadcast.findMany({
      where: { status: BroadcastStatus.LIVE },
      select: { listenerCount: true },
    });
    const activeListeners = activeBroadcasts.reduce((sum, b) => sum + b.listenerCount, 0);

    const recentUsers = await this.prisma.user.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        username: true,
        displayName: true,
        role: true,
        createdAt: true,
      },
    });

    const recentBroadcasts = await this.prisma.broadcast.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        artistProfile: {
          select: { displayName: true, slug: true },
        },
      },
    });

    return {
      stats: {
        totalUsers,
        totalArtists,
        liveBroadcasts,
        totalBroadcasts,
        activeListeners,
        pendingReports,
      },
      recentUsers,
      recentBroadcasts,
    };
  }

  async getUsers(page = 1, limit = 20, role?: UserRole, search?: string) {
    const skip = (page - 1) * limit;
    const where: any = {};

    if (role) {
      where.role = role;
    }

    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { username: { contains: search, mode: 'insensitive' } },
        { displayName: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          username: true,
          displayName: true,
          role: true,
          status: true,
          avatar: true,
          createdAt: true,
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      users,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async updateUserStatus(id: string, status: AccountStatus) {
    return this.prisma.user.update({
      where: { id },
      data: { status },
      select: {
        id: true,
        email: true,
        username: true,
        status: true,
      },
    });
  }

  async updateUserRole(id: string, role: UserRole) {
    return this.prisma.user.update({
      where: { id },
      data: { role },
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
      },
    });
  }

  async getBroadcasts(page = 1, limit = 20, status?: BroadcastStatus) {
    const skip = (page - 1) * limit;
    const where: any = {};
    if (status) {
      where.status = status;
    }

    const [broadcasts, total] = await Promise.all([
      this.prisma.broadcast.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          artistProfile: {
            select: { displayName: true, slug: true },
          },
        },
      }),
      this.prisma.broadcast.count({ where }),
    ]);

    return {
      broadcasts,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getReports(page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [reports, total] = await Promise.all([
      this.prisma.moderationReport.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          chatMessage: {
            include: {
              user: {
                select: { username: true, displayName: true },
              },
            },
          },
          reporter: {
            select: { username: true, displayName: true },
          },
        },
      }),
      this.prisma.moderationReport.count(),
    ]);

    return {
      reports,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async resolveReport(id: string, adminId: string, status: ReportStatus) {
    return this.prisma.moderationReport.update({
      where: { id },
      data: {
        status,
        resolvedBy: adminId,
        resolvedAt: new Date(),
      },
    });
  }
}
