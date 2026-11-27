import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateArtistProfileDto } from './dto/create-artist-profile.dto';
import { UpdateArtistProfileDto } from './dto/update-artist-profile.dto';
import { UserRole } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import * as bcrypt from 'bcrypt';

@Injectable()
export class ArtistsService {
  constructor(private prisma: PrismaService) {}

  async findAll(genre?: string, search?: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const where: any = {};

    if (genre) {
      where.genres = { has: genre };
    }

    if (search) {
      where.OR = [
        { displayName: { contains: search, mode: 'insensitive' } },
        { bio: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [artists, total] = await Promise.all([
      this.prisma.artistProfile.findMany({
        where,
        skip,
        take: limit,
        orderBy: { followerCount: 'desc' },
        include: {
          broadcasts: {
            where: { status: 'LIVE' },
            take: 1,
            select: {
              id: true,
              title: true,
              status: true,
              listenerCount: true,
            },
          },
        },
      }),
      this.prisma.artistProfile.count({ where }),
    ]);

    return {
      artists,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findBySlug(slug: string) {
    const artist = await this.prisma.artistProfile.findUnique({
      where: { slug },
      include: {
        broadcasts: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        user: {
          select: {
            id: true,
            username: true,
            displayName: true,
            createdAt: true,
          },
        },
      },
    });

    if (!artist) {
      throw new NotFoundException(`Artist @${slug} not found`);
    }

    return artist;
  }

  async createProfile(userId: string, dto: CreateArtistProfileDto) {
    const existing = await this.prisma.artistProfile.findUnique({
      where: { userId },
    });
    if (existing) {
      throw new ConflictException('Artist profile already exists for this account');
    }

    const slugTaken = await this.prisma.artistProfile.findUnique({
      where: { slug: dto.slug.toLowerCase() },
    });
    if (slugTaken) {
      throw new ConflictException('This slug is already taken');
    }

    // Elevate user role to ARTIST
    await this.prisma.user.update({
      where: { id: userId },
      data: { role: UserRole.ARTIST },
    });

    const profile = await this.prisma.artistProfile.create({
      data: {
        userId,
        slug: dto.slug.toLowerCase(),
        displayName: dto.displayName,
        bio: dto.bio,
        avatar: dto.avatar,
        coverImage: dto.coverImage,
        genres: dto.genres || [],
        socialLinks: dto.socialLinks || {},
      },
    });

    // Auto-create initial stream credential
    const rawKey = `live_${uuidv4().replace(/-/g, '')}`;
    const streamKeyHash = await bcrypt.hash(rawKey, 10);
    await this.prisma.streamCredential.create({
      data: {
        artistProfileId: profile.id,
        streamPath: profile.slug,
        streamKeyHash,
        isActive: true,
      },
    });

    return profile;
  }

  async updateProfile(userId: string, dto: UpdateArtistProfileDto) {
    const profile = await this.prisma.artistProfile.findUnique({
      where: { userId },
    });

    if (!profile) {
      throw new NotFoundException('Artist profile not found');
    }

    return this.prisma.artistProfile.update({
      where: { id: profile.id },
      data: {
        displayName: dto.displayName,
        bio: dto.bio,
        avatar: dto.avatar,
        coverImage: dto.coverImage,
        genres: dto.genres,
        socialLinks: dto.socialLinks,
      },
    });
  }

  async getMyProfile(userId: string) {
    const profile = await this.prisma.artistProfile.findUnique({
      where: { userId },
      include: {
        streamCredential: {
          select: {
            id: true,
            streamPath: true,
            isActive: true,
            createdAt: true,
          },
        },
        broadcasts: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
    });

    if (!profile) {
      throw new NotFoundException('You do not have an artist profile yet');
    }

    return profile;
  }
}
