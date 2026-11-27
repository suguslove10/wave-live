import { Test, TestingModule } from '@nestjs/testing';
import { StreamingService } from './streaming.service';
import { PrismaService } from '../../prisma/prisma.service';
import { BroadcastsService } from '../broadcasts/broadcasts.service';
import { UnauthorizedException } from '@nestjs/common';

describe('StreamingService', () => {
  let service: StreamingService;
  let prisma: any;
  let broadcastsService: any;

  beforeEach(async () => {
    prisma = {
      artistProfile: {
        findUnique: jest.fn(),
      },
      streamCredential: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        upsert: jest.fn(),
        updateMany: jest.fn(),
      },
    };

    broadcastsService = {
      markLive: jest.fn().mockResolvedValue({ id: 'bc-1', status: 'LIVE' }),
      endBroadcastByPath: jest.fn().mockResolvedValue({ id: 'bc-1', status: 'ENDED' }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StreamingService,
        { provide: PrismaService, useValue: prisma },
        { provide: BroadcastsService, useValue: broadcastsService },
      ],
    }).compile();

    service = module.get<StreamingService>(StreamingService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('handlePublishWebhook', () => {
    it('should reject publish if no active stream credential found', async () => {
      prisma.streamCredential.findFirst.mockResolvedValue(null);

      await expect(
        service.handlePublishWebhook('live/unknown-artist'),
      ).rejects.toThrow(UnauthorizedException);
    });
  });
});
