import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { SongRequestsService } from './song-requests.service';
import { CreateSongRequestDto } from './dto/create-song-request.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { SongRequestStatus, UserRole } from '@prisma/client';

@ApiTags('Song Requests')
@Controller()
export class SongRequestsController {
  constructor(private songRequestsService: SongRequestsService) {}

  @Post('broadcasts/:broadcastId/song-requests')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Submit a song request for a broadcast' })
  async create(
    @Param('broadcastId') broadcastId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateSongRequestDto,
  ) {
    return this.songRequestsService.create(broadcastId, userId, dto);
  }

  @Public()
  @Get('broadcasts/:broadcastId/song-requests')
  @ApiOperation({ summary: 'List song requests for a broadcast' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async findByBroadcast(
    @Param('broadcastId') broadcastId: string,
    @Query('page') page = '1',
    @Query('limit') limit = '50',
  ) {
    return this.songRequestsService.findByBroadcast(
      broadcastId,
      parseInt(page, 10),
      parseInt(limit, 10),
    );
  }

  @Patch('song-requests/:id/status')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update song request status (Artist/Admin)' })
  async updateStatus(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') role: UserRole,
    @Body('status') status: SongRequestStatus,
  ) {
    return this.songRequestsService.updateStatus(
      id,
      userId,
      status,
      role === UserRole.ADMIN,
    );
  }
}
