import { Controller, Post, Delete, Get, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { FollowsService } from './follows.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Follows')
@Controller()
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class FollowsController {
  constructor(private followsService: FollowsService) {}

  @Post('artists/:artistProfileId/follow')
  @ApiOperation({ summary: 'Follow an artist' })
  async follow(
    @CurrentUser('id') followerId: string,
    @Param('artistProfileId') artistProfileId: string,
  ) {
    return this.followsService.follow(followerId, artistProfileId);
  }

  @Delete('artists/:artistProfileId/follow')
  @ApiOperation({ summary: 'Unfollow an artist' })
  async unfollow(
    @CurrentUser('id') followerId: string,
    @Param('artistProfileId') artistProfileId: string,
  ) {
    return this.followsService.unfollow(followerId, artistProfileId);
  }

  @Get('artists/:artistProfileId/is-following')
  @ApiOperation({ summary: 'Check if following artist' })
  async isFollowing(
    @CurrentUser('id') followerId: string,
    @Param('artistProfileId') artistProfileId: string,
  ) {
    const isFollowing = await this.followsService.isFollowing(followerId, artistProfileId);
    return { isFollowing };
  }

  @Get('me/following')
  @ApiOperation({ summary: 'List followed artists' })
  async getFollowing(@CurrentUser('id') followerId: string) {
    return this.followsService.getFollowing(followerId);
  }
}
