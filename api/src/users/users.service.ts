import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from '../auth/auth.service';
import { EmailService } from '../email/email.service';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auth: AuthService,
    private readonly email: EmailService,
  ) {}

  async getMe(userId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        mfaEnabled: true,
        planType: true,
        lgpdConsentAt: true,
        emailVerifiedAt: true,
        createdAt: true,
      },
    });
    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }
    return user;
  }

  async updateMe(userId: string, dto: UpdateUserDto) {
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.phone !== undefined && { phone: dto.phone }),
      },
    });
    return this.getMe(userId);
  }

  async deleteMe(userId: string, code?: string) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: { id: true, mfaEnabled: true, email: true, name: true },
    });
    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }
    if (user.mfaEnabled) {
      if (!code || !/^\d{6}$/.test(code)) {
        throw new ForbiddenException('Código MFA é obrigatório para excluir a conta');
      }
      const valid = await this.auth.verifyTotpCode(userId, code);
      if (!valid) throw new ForbiddenException('Código MFA inválido');
    }
    await this.prisma.user.update({
      where: { id: userId },
      data: { deletedAt: new Date() },
    });
    await this.email.queueAccountDeletion(user.email, user.name ?? 'Usuário');
    return { message: 'Conta marcada para exclusão em até 30 dias' };
  }

  async exportData(userId: string, code?: string): Promise<{ json: Record<string, unknown> }> {
    const me = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: { id: true, mfaEnabled: true },
    });
    if (!me) {
      throw new NotFoundException('Usuário não encontrado');
    }
    if (me.mfaEnabled) {
      if (!code || !/^\d{6}$/.test(code)) {
        throw new ForbiddenException('Código MFA é obrigatório para exportar dados');
      }
      const valid = await this.auth.verifyTotpCode(userId, code);
      if (!valid) throw new ForbiddenException('Código MFA inválido');
    }
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      include: {
        documents: {
          where: { deletedAt: null },
          select: {
            id: true,
            title: true,
            description: true,
            mimeType: true,
            size: true,
            createdAt: true,
            category: { select: { name: true } },
          },
        },
      },
    });
    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }
    const { passwordHash, mfaSecret, ...rest } = user;
    const exportedAt = new Date().toISOString();
    const json = {
      user: rest,
      exportedAt,
    };
    await this.email.queueDataExportReady(user.email, user.name ?? 'Usuário', exportedAt);
    return { json };
  }
}
