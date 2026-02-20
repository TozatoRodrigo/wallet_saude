import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { RedisService } from '../redis/redis.service';
import { EmailService } from '../email/email.service';

const mockPrisma = {
  user: {
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
  },
};

const mockRedis = {
  getClient: jest.fn(() => ({
    get: jest.fn(),
    set: jest.fn(),
    setex: jest.fn(),
    del: jest.fn(),
  })),
};

const mockJwt = {
  sign: jest.fn().mockReturnValue('fake-access-token'),
  decode: jest.fn(),
};

const mockConfig = {
  get: jest.fn((key: string, def?: string) => {
    if (key === 'JWT_ACCESS_EXPIRES') return '15m';
    if (key === 'FRONTEND_URL') return 'http://localhost:3001';
    return def ?? '';
  }),
};

const mockEmail = {
  queueAccountConfirmation: jest.fn().mockResolvedValue(undefined),
};

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: JwtService, useValue: mockJwt },
        { provide: ConfigService, useValue: mockConfig },
        { provide: RedisService, useValue: mockRedis },
        { provide: EmailService, useValue: mockEmail },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    const redisClient = mockRedis.getClient();
    redisClient.setex.mockResolvedValue(undefined);
    redisClient.set.mockResolvedValue(undefined);
  });

  describe('register', () => {
    it('throws when lgpdConsent is false', async () => {
      await expect(
        service.register({
          email: 'a@b.com',
          password: 'password123',
          name: 'Test',
          lgpdConsent: false,
        }),
      ).rejects.toThrow(ConflictException);
      expect(mockPrisma.user.create).not.toHaveBeenCalled();
    });

    it('throws when email already exists', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: '1', email: 'a@b.com' });
      await expect(
        service.register({
          email: 'a@b.com',
          password: 'password123',
          name: 'Test',
          lgpdConsent: true,
        }),
      ).rejects.toThrow(ConflictException);
      expect(mockPrisma.user.create).not.toHaveBeenCalled();
    });

    it('creates user and returns tokens when valid', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockPrisma.user.create.mockResolvedValue({
        id: 'user-1',
        email: 'a@b.com',
        name: 'Test',
        createdAt: new Date(),
      });
      const result = await service.register({
        email: 'a@b.com',
        password: 'password123',
        name: 'Test',
        lgpdConsent: true,
      });
      expect(mockPrisma.user.create).toHaveBeenCalled();
      expect(result.user).toEqual(
        expect.objectContaining({ email: 'a@b.com', name: 'Test' }),
      );
      expect(result.accessToken).toBe('fake-access-token');
      expect(mockEmail.queueAccountConfirmation).toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('throws when user not found', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      await expect(
        service.login({ email: 'a@b.com', password: 'wrong' }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });
});
