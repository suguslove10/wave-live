import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { ArtistsService } from './artists.service';
import { CreateArtistProfileDto } from './dto/create-artist-profile.dto';
import { UpdateArtistProfileDto } from './dto/update-artist-profile.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('Artists')
@Controller('artists')
export class ArtistsController {
  constructor(private artistsService: ArtistsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Browse all artists' })
  @ApiQuery({ name: 'genre', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async findAll(
    @Query('genre') genre?: string,
    @Query('search') search?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    return this.artistsService.findAll(genre, search, parseInt(page, 10), parseInt(limit, 10));
  }

  @Get('profile/me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user artist profile' })
  async getMyProfile(@CurrentUser('id') userId: string) {
    return this.artistsService.getMyProfile(userId);
  }

  @Public()
  @Get(':slug')
  @ApiOperation({ summary: 'Get artist profile by slug' })
  async findBySlug(@Param('slug') slug: string) {
    return this.artistsService.findBySlug(slug);
  }

  @Post('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create artist profile' })
  async createProfile(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateArtistProfileDto,
  ) {
    return this.artistsService.createProfile(userId, dto);
  }

  @Patch('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update artist profile' })
  async updateProfile(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateArtistProfileDto,
  ) {
    return this.artistsService.updateProfile(userId, dto);
  }
}
