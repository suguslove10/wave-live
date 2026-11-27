import { Test, TestingModule } from '@nestjs/testing';
import { BroadcastsService } from './broadcasts.service';
import { PrismaService } from '../../prisma/prisma.service';
import { BroadcastStatus } from '@prisma/client';
import { BadRequestException } from '@nestjs/common';

describe('BroadcastsService', () => {
  let service: BroadcastsService;
  let prisma: any;

  beforeEach(async () => {
    prisma = {
      broadcast: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        count: jest.fn(),
      },
      artistProfile: {
        findUnique: jest.fn(),
      },
      broadcastAnalytics: {
        upsert: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BroadcastsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<BroadcastsService>(BroadcastsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should reject broadcast creation if active broadcast exists', async () => {
      prisma.artistProfile.findUnique.mockResolvedValue({ id: 'artist-1', slug: 'dj-test' });
      prisma.broadcast.findFirst.mockResolvedValue({ id: 'active-1', status: BroadcastStatus.LIVE });

      await expect(
        service.create('user-1', {
          title: 'New Set',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('markLive', () => {
    it('should transition pending broadcast to LIVE', async () => {
      prisma.broadcast.findFirst.mockResolvedValue({
        id: 'bc-1',
        title: 'Live Now',
        status: BroadcastStatus.READY,
      });

      prisma.broadcast.update.mockResolvedValue({
        id: 'bc-1',
        title: 'Live Now',
        status: BroadcastStatus.LIVE,
      });

      const res = await service.markLive('dj-test');
      expect(res?.status).toBe(BroadcastStatus.LIVE);
    });
  });
});
