import { Module } from '@nestjs/common';
import { ChatGateway } from './chat.gateway';
import { PresenceModule } from '../presence/presence.module';
import { JwtModule } from '@nestjs/jwt';

@Module({
  imports: [
    PresenceModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'dev-jwt-secret-wavelive-change-in-production-abc123xyz789',
    }),
  ],
  providers: [ChatGateway],
  exports: [ChatGateway],
})
export class ChatModule {}
