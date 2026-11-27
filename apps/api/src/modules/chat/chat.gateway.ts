import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { PresenceService } from '../presence/presence.service';
import { RedisService } from '../../redis/redis.service';
import { JwtService } from '@nestjs/jwt';

@WebSocketGateway({
  cors: {
    origin: '*',
    credentials: true,
  },
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(ChatGateway.name);

  constructor(
    private prisma: PrismaService,
    private presenceService: PresenceService,
    private redis: RedisService,
    private jwtService: JwtService,
  ) {}

  async handleConnection(client: Socket) {
    this.logger.debug(`Socket connected: ${client.id}`);
  }

  async handleDisconnect(client: Socket) {
    this.logger.debug(`Socket disconnected: ${client.id}`);
    const broadcastId = client.data?.broadcastId;
    if (broadcastId) {
      const count = await this.presenceService.removeSession(broadcastId, client.id);
      this.server.to(broadcastId).emit('presence:count', { count });
    }
  }

  @SubscribeMessage('chat:join')
  async handleJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { broadcastId: string; token?: string },
  ) {
    const { broadcastId, token } = data;
    if (!broadcastId) return;

    client.join(broadcastId);
    client.data.broadcastId = broadcastId;

    if (token) {
      try {
        const payload: any = this.jwtService.verify(token, {
          secret: process.env.JWT_SECRET || 'dev-jwt-secret-wavelive-change-in-production-abc123xyz789',
        });
        client.data.user = payload;
      } catch {}
    }

    // Send recent messages
    const recentMessages = await this.prisma.chatMessage.findMany({
      where: { broadcastId, isDeleted: false },
      take: 50,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatar: true,
            role: true,
          },
        },
      },
    });

    client.emit('chat:history', recentMessages.reverse());

    // Record presence
    const count = await this.presenceService.recordHeartbeat(
      broadcastId,
      client.id,
      client.data?.user?.sub,
    );
    this.server.to(broadcastId).emit('presence:count', { count });
  }

  @SubscribeMessage('chat:leave')
  async handleLeave(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { broadcastId: string },
  ) {
    if (data.broadcastId) {
      client.leave(data.broadcastId);
      const count = await this.presenceService.removeSession(data.broadcastId, client.id);
      this.server.to(data.broadcastId).emit('presence:count', { count });
    }
  }

  @SubscribeMessage('presence:heartbeat')
  async handleHeartbeat(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { broadcastId: string },
  ) {
    if (data.broadcastId) {
      const count = await this.presenceService.recordHeartbeat(
        data.broadcastId,
        client.id,
        client.data?.user?.sub,
      );
      this.server.to(data.broadcastId).emit('presence:count', { count });
    }
  }

  @SubscribeMessage('chat:message')
  async handleMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { broadcastId: string; content: string; token?: string },
  ) {
    const user = client.data?.user;
    if (!user) {
      client.emit('chat:error', { message: 'Must be logged in to chat' });
      return;
    }

    const { broadcastId, content } = data;
    if (!content || content.trim().length === 0) return;
    if (content.length > 300) {
      client.emit('chat:error', { message: 'Message too long (max 300 chars)' });
      return;
    }

    // Check rate limit: max 5 messages per 10s
    const rateLimitKey = `rate:chat:${user.sub}`;
    const msgCount = await this.redis.incr(rateLimitKey);
    if (msgCount === 1) {
      await this.redis.expire(rateLimitKey, 10);
    }
    if (msgCount > 5) {
      client.emit('chat:error', { message: 'You are chatting too fast. Please slow down.' });
      return;
    }

    // Check if muted
    const muteKey = `muted:${broadcastId}:${user.sub}`;
    const isMuted = await this.redis.get(muteKey);
    if (isMuted) {
      client.emit('chat:error', { message: 'You have been muted in this broadcast' });
      return;
    }

    const message = await this.prisma.chatMessage.create({
      data: {
        content: content.trim(),
        userId: user.sub,
        broadcastId,
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatar: true,
            role: true,
          },
        },
      },
    });

    this.server.to(broadcastId).emit('chat:new_message', message);
  }

  @SubscribeMessage('chat:delete')
  async handleDelete(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { messageId: string; broadcastId: string },
  ) {
    const user = client.data?.user;
    if (!user) return;

    // Check if user is artist/admin
    const broadcast = await this.prisma.broadcast.findUnique({
      where: { id: data.broadcastId },
      include: { artistProfile: true },
    });

    const isAuthorized =
      user.role === 'ADMIN' || (broadcast && broadcast.artistProfile.userId === user.sub);

    if (!isAuthorized) {
      client.emit('chat:error', { message: 'Not authorized to moderate this chat' });
      return;
    }

    await this.prisma.chatMessage.update({
      where: { id: data.messageId },
      data: { isDeleted: true },
    });

    this.server.to(data.broadcastId).emit('chat:message_deleted', { messageId: data.messageId });
  }

  // Helper method to emit events from controllers
  emitSongRequest(broadcastId: string, event: string, payload: any) {
    this.server.to(broadcastId).emit(event, payload);
  }
}
