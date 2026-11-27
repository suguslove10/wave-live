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
import { BroadcastsService } from './broadcasts.service';
import { CreateBroadcastDto } from './dto/create-broadcast.dto';
import { UpdateBroadcastDto } from './dto/update-broadcast.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { UserRole, BroadcastStatus } from '@prisma/client';

@ApiTags('Broadcasts')
@Controller('broadcasts')
export class BroadcastsController {
  constructor(private broadcastsService: BroadcastsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List all broadcasts (filterable)' })
  @ApiQuery({ name: 'status', enum: BroadcastStatus, required: false })
  @ApiQuery({ name: 'genre', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async findAll(
    @Query('status') status?: BroadcastStatus,
    @Query('genre') genre?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    return this.broadcastsService.findAll(status, genre, parseInt(page, 10), parseInt(limit, 10));
  }

  @Public()
  @Get('live')
  @ApiOperation({ summary: 'Get currently active live broadcasts' })
  async findLive() {
    return this.broadcastsService.findLive();
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get single broadcast by ID' })
  async findById(@Param('id') id: string) {
    return this.broadcastsService.findById(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ARTIST, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new broadcast (Artist only)' })
  async create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateBroadcastDto,
  ) {
    return this.broadcastsService.create(userId, dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ARTIST, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update broadcast metadata' })
  async update(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateBroadcastDto,
  ) {
    return this.broadcastsService.update(id, userId, dto);
  }

  @Post(':id/ready')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ARTIST, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mark broadcast as READY to stream' })
  async markReady(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.broadcastsService.markReady(id, userId);
  }

  @Post(':id/end')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'End an active broadcast' })
  async end(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.broadcastsService.endBroadcast(id, userId, role === UserRole.ADMIN);
  }

  @Get(':id/stats')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get statistics for a broadcast' })
  async getStats(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.broadcastsService.getStats(id, userId);
  }
}
