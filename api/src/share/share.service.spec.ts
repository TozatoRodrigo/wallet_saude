import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { ShareService } from './share.service';
import { PrismaService } from '../prisma/prisma.service';
import { DocumentsService } from '../documents/documents.service';
import { ConfigService } from '@nestjs/config';
import { EmailService } from '../email/email.service';

const mockPrisma = {
  document: { findFirst: jest.fn() },
  shareLink: {
    create: jest.fn(),
    findFirst: jest.fn(),
    update: jest.fn(),
  },
};

const mockDocuments = {
  getFileBuffer: jest.fn(),
};

const mockConfig = {
  get: jest.fn((key: string, def?: string) => {
    if (key === 'FRONTEND_URL') return 'http://localhost:3001';
    return def ?? '';
  }),
};

const mockEmail = {
  queueDocumentShared: jest.fn().mockResolvedValue(undefined),
};

describe('ShareService', () => {
  let service: ShareService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ShareService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: DocumentsService, useValue: mockDocuments },
        { provide: ConfigService, useValue: mockConfig },
        { provide: EmailService, useValue: mockEmail },
      ],
    }).compile();

    service = module.get<ShareService>(ShareService);
  });

  describe('createLink', () => {
    it('throws when document not found', async () => {
      mockPrisma.document.findFirst.mockResolvedValue(null);
      await expect(
        service.createLink('user-1', 'doc-1', 24, 10),
      ).rejects.toThrow(NotFoundException);
      expect(mockPrisma.shareLink.create).not.toHaveBeenCalled();
    });

    it('creates link and sends email', async () => {
      const doc = {
        id: 'doc-1',
        userId: 'user-1',
        title: 'My Doc',
        user: { email: 'u@x.com', name: 'User' },
      };
      mockPrisma.document.findFirst.mockResolvedValue(doc);
      const link = { id: 'link-1', token: 'abc', expiresAt: new Date(), maxViews: 10 };
      mockPrisma.shareLink.create.mockResolvedValue(link);
      const result = await service.createLink('user-1', 'doc-1', 24, 10);
      expect(result).toEqual(link);
      expect(mockPrisma.shareLink.create).toHaveBeenCalled();
      expect(mockEmail.queueDocumentShared).toHaveBeenCalledWith(
        'u@x.com',
        'User',
        'My Doc',
        expect.stringContaining('/share/'),
        expect.any(String),
      );
    });
  });

  describe('getByToken', () => {
    it('throws when link not found', async () => {
      mockPrisma.shareLink.findFirst.mockResolvedValue(null);
      await expect(service.getByToken('bad-token')).rejects.toThrow(NotFoundException);
    });

    it('throws when link expired', async () => {
      mockPrisma.shareLink.findFirst.mockResolvedValue({
        id: 'l1',
        token: 't',
        expiresAt: new Date(Date.now() - 1000),
        viewCount: 0,
        maxViews: 5,
      });
      await expect(service.getByToken('t')).rejects.toThrow(ForbiddenException);
    });

    it('throws when max views reached', async () => {
      mockPrisma.shareLink.findFirst.mockResolvedValue({
        id: 'l1',
        token: 't',
        expiresAt: new Date(Date.now() + 3600000),
        viewCount: 5,
        maxViews: 5,
      });
      await expect(service.getByToken('t')).rejects.toThrow(ForbiddenException);
    });

    it('increments viewCount and returns link', async () => {
      const link = {
        id: 'l1',
        token: 't',
        expiresAt: new Date(Date.now() + 3600000),
        viewCount: 0,
        maxViews: 5,
        document: { category: { name: 'Health' } },
      };
      mockPrisma.shareLink.findFirst.mockResolvedValue(link);
      mockPrisma.shareLink.update.mockResolvedValue({});
      const result = await service.getByToken('t');
      expect(result).toEqual(link);
      expect(mockPrisma.shareLink.update).toHaveBeenCalledWith({
        where: { id: 'l1' },
        data: { viewCount: 1 },
      });
    });
  });

  describe('getFileByToken', () => {
    it('throws when link not found', async () => {
      mockPrisma.shareLink.findFirst.mockResolvedValue(null);
      await expect(service.getFileByToken('bad')).rejects.toThrow(NotFoundException);
    });

    it('returns file buffer from DocumentsService when valid', async () => {
      mockPrisma.shareLink.findFirst.mockResolvedValue({
        id: 'l1',
        token: 't',
        expiresAt: new Date(Date.now() + 3600000),
        viewCount: 0,
        maxViews: 5,
        documentId: 'doc-1',
        document: { userId: 'user-1', id: 'doc-1' },
      });
      mockDocuments.getFileBuffer.mockResolvedValue({
        buffer: Buffer.from('pdf'),
        mimeType: 'application/pdf',
      });
      const result = await service.getFileByToken('t');
      expect(result).toEqual({ buffer: Buffer.from('pdf'), mimeType: 'application/pdf' });
      expect(mockDocuments.getFileBuffer).toHaveBeenCalledWith('user-1', 'doc-1');
    });
  });

  describe('revoke', () => {
    it('throws when link not found or not owned by user', async () => {
      mockPrisma.shareLink.findFirst.mockResolvedValue(null);
      await expect(service.revoke('user-1', 'link-1')).rejects.toThrow(NotFoundException);

      mockPrisma.shareLink.findFirst.mockResolvedValue({
        id: 'link-1',
        document: { userId: 'other-user' },
      });
      await expect(service.revoke('user-1', 'link-1')).rejects.toThrow(NotFoundException);
    });

    it('deactivates link when owned by user', async () => {
      mockPrisma.shareLink.findFirst.mockResolvedValue({
        id: 'link-1',
        document: { userId: 'user-1' },
      });
      mockPrisma.shareLink.update.mockResolvedValue({});
      const result = await service.revoke('user-1', 'link-1');
      expect(result).toEqual({ ok: true });
      expect(mockPrisma.shareLink.update).toHaveBeenCalledWith({
        where: { id: 'link-1' },
        data: { isActive: false },
      });
    });
  });
});
