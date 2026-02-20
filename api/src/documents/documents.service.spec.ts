import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { DocumentsService } from './documents.service';
import { PrismaService } from '../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';

const mockPrisma = {
  document: {
    create: jest.fn(),
    findMany: jest.fn(),
    findFirst: jest.fn(),
    update: jest.fn(),
  },
};

const mockConfig = {
  get: jest.fn((key: string, def?: string) => {
    if (key === 'ENCRYPTION_MASTER_KEY') return 'a'.repeat(32);
    if (key === 'MINIO_ACCESS_KEY' || key === 'MINIO_SECRET_KEY') return '';
    if (key === 'MINIO_BUCKET') return 'phr-documents';
    return def ?? '';
  }),
};

describe('DocumentsService', () => {
  let service: DocumentsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DocumentsService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: ConfigService, useValue: mockConfig },
      ],
    }).compile();

    service = module.get<DocumentsService>(DocumentsService);
  });

  describe('create', () => {
    it('throws when ENCRYPTION_MASTER_KEY is too short', async () => {
      const shortKeyConfig = {
        get: jest.fn((key: string) => (key === 'ENCRYPTION_MASTER_KEY' ? 'short' : '')),
      };
      const mod = await Test.createTestingModule({
        providers: [
          DocumentsService,
          { provide: PrismaService, useValue: mockPrisma },
          { provide: ConfigService, useValue: shortKeyConfig },
        ],
      }).compile();
      const svc = mod.get<DocumentsService>(DocumentsService);
      await expect(
        svc.create('user-1', 'cat-1', 'Title', {
          buffer: Buffer.from('x'),
          mimetype: 'application/pdf',
          size: 1,
        }),
      ).rejects.toThrow('ENCRYPTION_MASTER_KEY');
    });

    it('creates document and returns it', async () => {
      const created = {
        id: 'doc-1',
        userId: 'user-1',
        categoryId: 'cat-1',
        title: 'Test',
        fileKey: 'users/user-1/xxx',
        mimeType: 'application/pdf',
        size: 10,
      };
      mockPrisma.document.create.mockResolvedValue(created);
      const result = await service.create('user-1', 'cat-1', 'Title', {
        buffer: Buffer.from('content'),
        mimetype: 'application/pdf',
        size: 7,
      });
      expect(result).toEqual(created);
      expect(mockPrisma.document.create).toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('returns documents for user', async () => {
      mockPrisma.document.findMany.mockResolvedValue([{ id: 'd1', title: 'Doc 1' }]);
      const result = await service.findAll('user-1');
      expect(result).toHaveLength(1);
      expect(mockPrisma.document.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: 'user-1', deletedAt: null },
          orderBy: { createdAt: 'desc' },
        }),
      );
    });

    it('filters by categoryId when provided', async () => {
      mockPrisma.document.findMany.mockResolvedValue([]);
      await service.findAll('user-1', 'cat-1');
      expect(mockPrisma.document.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: 'user-1', deletedAt: null, categoryId: 'cat-1' },
        }),
      );
    });
  });

  describe('findOne', () => {
    it('throws when document not found', async () => {
      mockPrisma.document.findFirst.mockResolvedValue(null);
      await expect(service.findOne('user-1', 'doc-1')).rejects.toThrow(NotFoundException);
    });

    it('returns document when found', async () => {
      const doc = { id: 'doc-1', title: 'Test', category: { name: 'Health' } };
      mockPrisma.document.findFirst.mockResolvedValue(doc);
      const result = await service.findOne('user-1', 'doc-1');
      expect(result).toEqual(doc);
    });
  });

  describe('delete', () => {
    it('soft-deletes document', async () => {
      const doc = { id: 'doc-1', fileKey: 'users/u1/key', title: 'Test' };
      mockPrisma.document.findFirst.mockResolvedValue(doc);
      mockPrisma.document.update.mockResolvedValue({});
      const result = await service.delete('user-1', 'doc-1');
      expect(result).toEqual({ ok: true });
      expect(mockPrisma.document.update).toHaveBeenCalledWith({
        where: { id: 'doc-1' },
        data: { deletedAt: expect.any(Date) },
      });
    });
  });
});
