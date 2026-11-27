import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { PrismaModule } from './prisma/prisma.module';
import { RedisModule } from './redis/redis.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { ArtistsModule } from './modules/artists/artists.module';
import { BroadcastsModule } from './modules/broadcasts/broadcasts.module';
import { StreamingModule } from './modules/streaming/streaming.module';
import { ChatModule } from './modules/chat/chat.module';
import { SongRequestsModule } from './modules/song-requests/song-requests.module';
import { FollowsModule } from './modules/follows/follows.module';
import { PresenceModule } from './modules/presence/presence.module';
import { AdminModule } from './modules/admin/admin.module';
import { HealthModule } from './modules/health/health.module';
import { MetricsModule } from './modules/metrics/metrics.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '../../.env',
    }),
    ThrottlerModule.forRoot([
      {
        ttl: parseInt(process.env.THROTTLE_TTL || '60', 10),
        limit: parseInt(process.env.THROTTLE_LIMIT || '100', 10),
      },
    ]),
    PrismaModule,
    RedisModule,
    AuthModule,
    UsersModule,
    ArtistsModule,
    BroadcastsModule,
    StreamingModule,
    ChatModule,
    SongRequestsModule,
    FollowsModule,
    PresenceModule,
    AdminModule,
    HealthModule,
    MetricsModule,
  ],
})
export class AppModule {}
