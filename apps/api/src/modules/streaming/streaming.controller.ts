import { Controller, Get, Post, Delete, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { StreamingService } from './streaming.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Streaming')
@Controller('streaming')
export class StreamingController {
  constructor(private streamingService: StreamingService) {}

  @Get('credentials/info')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ARTIST, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current artist streaming configuration' })
  async getCredentialsInfo(@CurrentUser('id') userId: string) {
    return this.streamingService.getCredentialsInfo(userId);
  }

  @Post('credentials/rotate')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ARTIST, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Generate or rotate stream key' })
  async rotateCredentials(@CurrentUser('id') userId: string) {
    return this.streamingService.generateOrRotateKey(userId);
  }

  @Delete('credentials')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ARTIST, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Revoke active stream key' })
  async revokeCredentials(@CurrentUser('id') userId: string) {
    return this.streamingService.revokeKey(userId);
  }

  // MediaMTX Official HTTP Authentication Webhook
  @Public()
  @Post('webhook/auth')
  @ApiOperation({ summary: 'MediaMTX HTTP Authentication Webhook' })
  async authWebhook(@Body() body: any) {
    // Only 'publish' action requires artist stream key authorization
    // All other actions (read, api, metrics, playback) are permitted
    if (body.action && body.action !== 'publish') {
      return { status: 'OK' };
    }

    // Broadcaster is publishing RTMP stream:
    const path = body.path || '';
    const query = body.query || body.password || '';
    return this.streamingService.handlePublishWebhook(path, query);
  }

  // MediaMTX Integration Webhooks
  @Public()
  @Get('webhook/publish')
  @ApiOperation({ summary: 'MediaMTX onPublish webhook authorization' })
  @ApiQuery({ name: 'path', required: true })
  @ApiQuery({ name: 'query', required: false })
  async publishWebhook(
    @Query('path') path: string,
    @Query('query') query?: string,
  ) {
    return this.streamingService.handlePublishWebhook(path, query);
  }

  @Public()
  @Get('webhook/unpublish')
  @ApiOperation({ summary: 'MediaMTX onUnpublish webhook notification' })
  @ApiQuery({ name: 'path', required: true })
  async unpublishWebhook(@Query('path') path: string) {
    return this.streamingService.handleUnpublishWebhook(path);
  }

  @Public()
  @Get('health')
  @ApiOperation({ summary: 'Check MediaMTX streaming server status' })
  async health() {
    return this.streamingService.getMediaServerHealth();
  }
}
