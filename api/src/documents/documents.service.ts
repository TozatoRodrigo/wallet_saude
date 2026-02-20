import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import * as Minio from 'minio';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const KEY_LENGTH = 32;

@Injectable()
export class DocumentsService {
  private minio: Minio.Client | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {
    const endpoint = this.config.get('MINIO_ENDPOINT', 'localhost');
    const port = parseInt(this.config.get('MINIO_PORT', '9000'), 10);
    const useSSL = this.config.get('MINIO_USE_SSL', 'false') === 'true';
    const accessKey = this.config.get('MINIO_ACCESS_KEY', '');
    const secretKey = this.config.get('MINIO_SECRET_KEY', '');
    if (accessKey && secretKey) {
      this.minio = new Minio.Client({
        endPoint: endpoint,
        port,
        useSSL,
        accessKey,
        secretKey,
      });
    }
  }

  private getBucket() {
    return this.config.get('MINIO_BUCKET', 'phr-documents');
  }

  async create(
    userId: string,
    categoryId: string,
    title: string,
    file: { buffer: Buffer; mimetype: string; size: number },
    description?: string,
  ) {
    const masterKey = this.config.get('ENCRYPTION_MASTER_KEY');
    if (!masterKey || masterKey.length < 32) {
      throw new Error('ENCRYPTION_MASTER_KEY must be at least 32 bytes');
    }
    const iv = crypto.randomBytes(IV_LENGTH);
    const key = crypto.scryptSync(masterKey, 'phr-salt', KEY_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
    const encrypted = Buffer.concat([cipher.update(file.buffer), cipher.final()]);
    const authTag = cipher.getAuthTag();
    const combined = Buffer.concat([iv, authTag, encrypted]);

    const fileKey = `users/${userId}/${crypto.randomUUID()}`;
    const fileHash = crypto.createHash('sha256').update(file.buffer).digest('hex');

    if (this.minio) {
      await this.minio.putObject(this.getBucket(), fileKey, combined, combined.length, {
        'Content-Type': 'application/octet-stream',
      });
    }

    return this.prisma.document.create({
      data: {
        userId,
        categoryId,
        title,
        description: description ?? null,
        fileKey,
        fileHash,
        mimeType: file.mimetype,
        size: file.size,
        encryptionIv: iv.toString('hex'),
      },
    });
  }

  async findAll(userId: string, categoryId?: string) {
    return this.prisma.document.findMany({
      where: { userId, deletedAt: null, ...(categoryId && { categoryId }) },
      orderBy: { createdAt: 'desc' },
      include: { category: { select: { id: true, name: true, icon: true, color: true } } },
    });
  }

  async findOne(userId: string, id: string) {
    const doc = await this.prisma.document.findFirst({
      where: { id, userId, deletedAt: null },
      include: { category: { select: { id: true, name: true } } },
    });
    if (!doc) {
      throw new NotFoundException('Documento não encontrado');
    }
    return doc;
  }

  async getFileBuffer(userId: string, id: string): Promise<{ buffer: Buffer; mimeType: string }> {
    const doc = await this.findOne(userId, id);
    if (!this.minio) {
      return { buffer: Buffer.from([]), mimeType: doc.mimeType };
    }
    const stream = await this.minio.getObject(this.getBucket(), doc.fileKey);
    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
      chunks.push(chunk as Buffer);
    }
    const combined = Buffer.concat(chunks);
    const masterKey = this.config.get('ENCRYPTION_MASTER_KEY');
    if (!masterKey || !doc.encryptionIv) {
      return { buffer: combined, mimeType: doc.mimeType };
    }
    const key = crypto.scryptSync(masterKey, 'phr-salt', KEY_LENGTH);
    const iv = Buffer.from(doc.encryptionIv, 'hex');
    const authTag = combined.subarray(iv.length, iv.length + 16);
    const encrypted = combined.subarray(iv.length + 16);
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);
    const buffer = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return { buffer, mimeType: doc.mimeType };
  }

  async delete(userId: string, id: string) {
    const doc = await this.findOne(userId, id);
    await this.prisma.document.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    if (this.minio) {
      try {
        await this.minio.removeObject(this.getBucket(), doc.fileKey);
      } catch {
        // ignore
      }
    }
    return { ok: true };
  }
}