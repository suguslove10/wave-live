import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { PrismaService } from '../../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { UserRole, AccountStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: any;
  let jwt: any;

  beforeEach(async () => {
    prisma = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
      },
      artistProfile: {
        create: jest.fn(),
      },
      streamCredential: {
        create: jest.fn(),
      },
      refreshToken: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
    };

    jwt = {
      sign: jest.fn().mockReturnValue('mock-jwt-token'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwt },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('register', () => {
    it('should throw ConflictException if email exists', async () => {
      prisma.user.findUnique.mockResolvedValueOnce({ id: '1' });
      await expect(
        service.register({
          email: 'test@wavelive.dev',
          username: 'testuser',
          displayName: 'Test User',
          password: 'Password123!',
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('should register a new user successfully', async () => {
      prisma.user.findUnique
        .mockResolvedValueOnce(null) // email check
        .mockResolvedValueOnce(null) // username check
        .mockResolvedValueOnce({
          id: 'user-1',
          email: 'new@wavelive.dev',
          username: 'newuser',
          role: UserRole.LISTENER,
          status: AccountStatus.ACTIVE,
        }); // getCurrentUser check

      prisma.user.create.mockResolvedValue({
        id: 'user-1',
        email: 'new@wavelive.dev',
        username: 'newuser',
        displayName: 'New User',
        role: UserRole.LISTENER,
        status: AccountStatus.ACTIVE,
      });

      const result = await service.register({
        email: 'new@wavelive.dev',
        username: 'newuser',
        displayName: 'New User',
        password: 'Password123!',
      });

      expect(result.accessToken).toBe('mock-jwt-token');
      expect(result.refreshToken).toBeDefined();
    });
  });

  describe('login', () => {
    it('should throw UnauthorizedException if user not found', async () => {
      prisma.user.findUnique.mockResolvedValueOnce(null);
      await expect(
        service.login({
          email: 'missing@wavelive.dev',
          password: 'wrong',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException if password does not match', async () => {
      const hash = await bcrypt.hash('CorrectPass123!', 10);
      prisma.user.findUnique.mockResolvedValueOnce({
        id: 'user-1',
        email: 'user@wavelive.dev',
        passwordHash: hash,
        status: AccountStatus.ACTIVE,
      });

      await expect(
        service.login({
          email: 'user@wavelive.dev',
          password: 'WrongPassword!',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });
});
