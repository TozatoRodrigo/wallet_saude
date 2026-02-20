import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { DocumentsService } from '../documents/documents.service';
import { EmailService } from '../email/email.service';
import * as crypto from 'crypto';

@Injectable()
export class ShareService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly documents: DocumentsService,
    private readonly config: ConfigService,
    private readonly email: EmailService,
  ) {}

  async createLink(userId: string, documentId: string, expiresInHours: number, maxViews: number) {
    const doc = await this.prisma.document.findFirst({
      where: { id: documentId, userId, deletedAt: null },
      include: { user: { select: { email: true, name: true } } },
    });
    if (!doc) {
      throw new NotFoundException('Documento não encontrado');
    }
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + expiresInHours * 60 * 60 * 1000);
    const link = await this.prisma.shareLink.create({
      data: {
        documentId,
        token,
        expiresAt,
        maxViews,
      },
    });
    const baseUrl = this.config.get('FRONTEND_URL', 'http://localhost:3001').replace(/\/$/, '');
    const shareUrl = `${baseUrl}/share/${link.token}`;
    await this.email.queueDocumentShared(
      doc.user.email,
      doc.user.name ?? 'Usuário',
      doc.title,
      shareUrl,
      expiresAt.toISOString(),
    );
    return link;
  }

  async getByToken(token: string) {
    const link = await this.prisma.shareLink.findFirst({
      where: { token, isActive: true, document: { deletedAt: null } },
      include: {
        document: { include: { category: { select: { name: true } } } },
      },
    });
    if (!link) {
      throw new NotFoundException('Link não encontrado');
    }
    if (link.expiresAt < new Date()) {
      throw new ForbiddenException('Link expirado');
    }
    if (link.viewCount >= link.maxViews) {
      throw new ForbiddenException('Limite de visualizações atingido');
    }
    await this.prisma.shareLink.update({
      where: { id: link.id },
      data: { viewCount: link.viewCount + 1 },
    });
    return link;
  }

  async getFileByToken(token: string): Promise<{ buffer: Buffer; mimeType: string }> {
    const link = await this.prisma.shareLink.findFirst({
      where: { token, isActive: true, document: { deletedAt: null } },
      include: { document: true },
    });
    if (!link) {
      throw new NotFoundException('Link não encontrado');
    }
    if (link.expiresAt < new Date()) {
      throw new ForbiddenException('Link expirado');
    }
    if (link.viewCount >= link.maxViews) {
      throw new ForbiddenException('Limite de visualizações atingido');
    }
    return this.documents.getFileBuffer(link.document.userId, link.documentId);
  }

  async revoke(userId: string, shareId: string) {
    const link = await this.prisma.shareLink.findFirst({
      where: { id: shareId },
      include: { document: true },
    });
    if (!link || link.document.userId !== userId) {
      throw new NotFoundException('Link não encontrado');
    }
    await this.prisma.shareLink.update({
      where: { id: shareId },
      data: { isActive: false },
    });
    return { ok: true };
  }
}