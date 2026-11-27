import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class FollowsService {
  constructor(private prisma: PrismaService) {}

  async follow(followerId: string, artistProfileId: string) {
    const artist = await this.prisma.artistProfile.findUnique({
      where: { id: artistProfileId },
    });

    if (!artist) {
      throw new NotFoundException('Artist profile not found');
    }

    const existing = await this.prisma.follow.findUnique({
      where: {
        followerId_artistProfileId: {
          followerId,
          artistProfileId,
        },
      },
    });

    if (existing) {
      return { following: true, message: 'Already following' };
    }

    await this.prisma.$transaction([
      this.prisma.follow.create({
        data: {
          followerId,
          artistProfileId,
        },
      }),
      this.prisma.artistProfile.update({
        where: { id: artistProfileId },
        data: { followerCount: { increment: 1 } },
      }),
    ]);

    return { following: true, message: 'Followed successfully' };
  }

  async unfollow(followerId: string, artistProfileId: string) {
    const existing = await this.prisma.follow.findUnique({
      where: {
        followerId_artistProfileId: {
          followerId,
          artistProfileId,
        },
      },
    });

    if (!existing) {
      return { following: false, message: 'Not following' };
    }

    await this.prisma.$transaction([
      this.prisma.follow.delete({
        where: {
          followerId_artistProfileId: {
            followerId,
            artistProfileId,
          },
        },
      }),
      this.prisma.artistProfile.update({
        where: { id: artistProfileId },
        data: { followerCount: { decrement: 1 } },
      }),
    ]);

    return { following: false, message: 'Unfollowed successfully' };
  }

  async isFollowing(followerId: string, artistProfileId: string): Promise<boolean> {
    const follow = await this.prisma.follow.findUnique({
      where: {
        followerId_artistProfileId: {
          followerId,
          artistProfileId,
        },
      },
    });
    return !!follow;
  }

  async getFollowing(followerId: string) {
    return this.prisma.follow.findMany({
      where: { followerId },
      include: {
        artistProfile: {
          select: {
            id: true,
            slug: true,
            displayName: true,
            avatar: true,
            genres: true,
          },
        },
      },
    });
  }
}
