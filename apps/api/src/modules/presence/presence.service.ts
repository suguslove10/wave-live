import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from '../../redis/redis.service';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class PresenceService {
  private readonly logger = new Logger(PresenceService.name);
  private readonly TTL_SECONDS = 30; // 30s session TTL

  constructor(
    private redis: RedisService,
    private prisma: PrismaService,
  ) {}

  async recordHeartbeat(broadcastId: string, sessionId: string, userId?: string) {
    const key = `presence:${broadcastId}`;
    const now = Date.now();
    const expireBefore = now - this.TTL_SECONDS * 1000;

    // Add session with timestamp score
    await this.redis.zadd(key, now, sessionId);
    // Remove expired sessions
    await this.redis.zremrangebyscore(key, 0, expireBefore);

    // Get current count
    const count = await this.redis.zcard(key);

    // Update broadcast peak listener count in DB if needed
    const broadcast = await this.prisma.broadcast.findUnique({
      where: { id: broadcastId },
      select: { listenerCount: true, peakListenerCount: true },
    });

    if (broadcast) {
      const peak = Math.max(broadcast.peakListenerCount, count);
      await this.prisma.broadcast.update({
        where: { id: broadcastId },
        data: {
          listenerCount: count,
          peakListenerCount: peak,
        },
      });
    }

    return count;
  }

  async removeSession(broadcastId: string, sessionId: string) {
    const key = `presence:${broadcastId}`;
    await this.redis.getClient()?.zrem?.(key, sessionId);
    const count = await this.redis.zcard(key);

    await this.prisma.broadcast.update({
      where: { id: broadcastId },
      data: { listenerCount: count },
    }).catch(() => {});

    return count;
  }

  async getCount(broadcastId: string): Promise<number> {
    const key = `presence:${broadcastId}`;
    const now = Date.now();
    const expireBefore = now - this.TTL_SECONDS * 1000;
    await this.redis.zremrangebyscore(key, 0, expireBefore);
    return this.redis.zcard(key);
  }
}
