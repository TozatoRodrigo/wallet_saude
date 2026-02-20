import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { UsersService } from './users.service';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from '../auth/auth.service';
import { EmailService } from '../email/email.service';

const mockPrisma = {
  user: {
    findFirst: jest.fn(),
    update: jest.fn(),
  },
};

const mockAuth = {
  verifyTotpCode: jest.fn(),
};

const mockEmail = {
  queueDataExportReady: jest.fn().mockResolvedValue(undefined),
  queueAccountDeletion: jest.fn().mockResolvedValue(undefined),
};

describe('UsersService', () => {
  let service: UsersService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: AuthService, useValue: mockAuth },
        { provide: EmailService, useValue: mockEmail },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  describe('getMe', () => {
    it('throws when user not found', async () => {
      mockPrisma.user.findFirst.mockResolvedValue(null);
      await expect(service.getMe('user-1')).rejects.toThrow(NotFoundException);
    });

    it('returns user without sensitive fields', async () => {
      mockPrisma.user.findFirst.mockResolvedValue({
        id: 'user-1',
        email: 'a@b.com',
        name: 'Test',
        mfaEnabled: false,
      });
      const result = await service.getMe('user-1');
      expect(result.email).toBe('a@b.com');
      expect(result.name).toBe('Test');
    });
  });

  describe('deleteMe', () => {
    it('throws when user not found', async () => {
      mockPrisma.user.findFirst.mockResolvedValue(null);
      await expect(service.deleteMe('user-1')).rejects.toThrow(NotFoundException);
    });

    it('throws when mfaEnabled and code missing', async () => {
      mockPrisma.user.findFirst.mockResolvedValue({
        id: 'user-1',
        mfaEnabled: true,
        email: 'a@b.com',
        name: 'Test',
      });
      await expect(service.deleteMe('user-1')).rejects.toThrow(ForbiddenException);
      expect(mockPrisma.user.update).not.toHaveBeenCalled();
    });

    it('soft-deletes when no MFA', async () => {
      mockPrisma.user.findFirst.mockResolvedValue({
        id: 'user-1',
        mfaEnabled: false,
        email: 'a@b.com',
        name: 'Test',
      });
      mockPrisma.user.update.mockResolvedValue({});
      const result = await service.deleteMe('user-1');
      expect(result.message).toContain('30 dias');
      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: { deletedAt: expect.any(Date) },
      });
      expect(mockEmail.queueAccountDeletion).toHaveBeenCalledWith('a@b.com', 'Test');
    });
  });
});
