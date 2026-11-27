import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';

@Injectable()
export class HealthService {
  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
  ) {}

  async checkBasic() {
    return {
      status: 'ok',
      service: 'wave-live-api',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    };
  }

  async checkReadiness() {
    let dbStatus = 'ok';
    let redisStatus = 'ok';
    let mediamtxStatus = 'unknown';

    // Check DB
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      dbStatus = 'down';
    }

    // Check Redis
    const isRedisOk = await this.redis.isHealthy();
    if (!isRedisOk) redisStatus = 'down';

    // Check MediaMTX
    try {
      const res = await fetch(`${process.env.MEDIAMTX_API_URL || 'http://localhost:9997'}/v3/paths/list`);
      mediamtxStatus = res.ok ? 'ok' : 'down';
    } catch {
      mediamtxStatus = 'down';
    }

    const isHealthy = dbStatus === 'ok' && redisStatus === 'ok';

    return {
      status: isHealthy ? 'ok' : 'degraded',
      services: {
        database: dbStatus,
        redis: redisStatus,
        mediamtx: mediamtxStatus,
      },
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    };
  }
}
