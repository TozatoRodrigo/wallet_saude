import { Injectable, UnauthorizedException, ConflictException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as argon2 from 'argon2';
import * as speakeasy from 'speakeasy';
import * as QRCode from 'qrcode';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import { EmailService } from '../email/email.service';
import * as nodeCrypto from 'crypto';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

const REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days
const BLACKLIST_PREFIX = 'blacklist:';
const MFA_PENDING_PREFIX = 'mfa-pending:';
const MFA_PENDING_TTL = 300; // 5 min
const PASSWORD_RESET_PREFIX = 'password-reset:';
const PASSWORD_RESET_TTL = 3600; // 1h
const EMAIL_CONFIRM_PREFIX = 'email-confirm:';
const EMAIL_CONFIRM_TTL = 24 * 3600; // 24h

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly redis: RedisService,
    private readonly email: EmailService,
  ) {}

  async register(dto: RegisterDto) {
    if (!dto.lgpdConsent) {
      throw new ConflictException('Consentimento LGPD é obrigatório');
    }
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) {
      throw new ConflictException('E-mail já cadastrado');
    }
    const passwordHash = await argon2.hash(dto.password, { type: argon2.argon2id });
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        name: dto.name,
        lgpdConsentAt: new Date(),
      },
      select: { id: true, email: true, name: true, createdAt: true },
    });
    const confirmToken = nodeCrypto.randomBytes(32).toString('hex');
    const redis = this.redis.getClient();
    await redis.setex(EMAIL_CONFIRM_PREFIX + confirmToken, EMAIL_CONFIRM_TTL, user.id);
    const baseUrl = this.config.get('FRONTEND_URL', 'http://localhost:3001').replace(/\/$/, '');
    const confirmationUrl = `${baseUrl}/auth/confirm-email?token=${confirmToken}`;
    await this.email.queueAccountConfirmation(user.email, user.name, confirmationUrl);
    const tokens = await this.issueTokens(user.id, user.email);
    return { user, ...tokens };
  }

  async confirmEmail(token: string) {
    const redis = this.redis.getClient();
    const key = EMAIL_CONFIRM_PREFIX + token;
    const userId = await redis.get(key);
    if (!userId) {
      throw new BadRequestException('Link inválido ou expirado. Solicite um novo e-mail de confirmação.');
    }
    await redis.del(key);
    await this.prisma.user.update({
      where: { id: userId },
      data: { emailVerifiedAt: new Date() },
    });
    return { ok: true };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email, deletedAt: null },
      select: { id: true, email: true, name: true, passwordHash: true, mfaEnabled: true },
    });
    if (!user) {
      throw new UnauthorizedException('Credenciais inválidas');
    }
    const valid = await argon2.verify(user.passwordHash, dto.password);
    if (!valid) {
      throw new UnauthorizedException('Credenciais inválidas');
    }
    if (user.mfaEnabled) {
      const mfaPendingToken = crypto.randomUUID();
      const redis = this.redis.getClient();
      await redis.setex(MFA_PENDING_PREFIX + mfaPendingToken, MFA_PENDING_TTL, user.id);
      return {
        requiresMfa: true,
        mfaPendingToken,
        user: { id: user.id, email: user.email, name: user.name },
      };
    }
    const tokens = await this.issueTokens(user.id, user.email);
    return {
      user: { id: user.id, email: user.email, name: user.name },
      ...tokens,
    };
  }

  async confirmMfaLogin(mfaPendingToken: string, code: string) {
    const redis = this.redis.getClient();
    const key = MFA_PENDING_PREFIX + mfaPendingToken;
    const userId = await redis.get(key);
    if (!userId) {
      throw new UnauthorizedException('Sessão MFA expirada. Faça login novamente.');
    }
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
    });
    if (!user || !user.mfaSecret) {
      await redis.del(key);
      throw new UnauthorizedException('Usuário não encontrado ou MFA não configurado');
    }
    const valid = speakeasy.totp.verify({
      secret: user.mfaSecret,
      encoding: 'base32',
      token: code,
      window: 1,
    });
    if (!valid) {
      throw new UnauthorizedException('Código inválido');
    }
    await redis.del(key);
    const tokens = await this.issueTokens(user.id, user.email);
    return {
      user: { id: user.id, email: user.email, name: user.name },
      ...tokens,
    };
  }

  async refresh(refreshToken: string) {
    const redis = this.redis.getClient();
    const key = `refresh:${refreshToken}`;
    const userId = await redis.get(key);
    if (!userId) {
      throw new UnauthorizedException('Refresh token inválido ou expirado');
    }
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
    });
    if (!user) {
      await redis.del(key);
      throw new UnauthorizedException('Usuário não encontrado');
    }
    await redis.del(key);
    return this.issueTokens(user.id, user.email);
  }

  async logout(accessToken: string) {
    const decoded = this.jwt.decode(accessToken) as { exp?: number } | null;
    if (decoded?.exp) {
      const ttl = decoded.exp - Math.floor(Date.now() / 1000);
      if (ttl > 0) {
        await this.redis.set(BLACKLIST_PREFIX + accessToken, '1', ttl);
      }
    }
    return { ok: true };
  }

  isTokenBlacklisted(token: string): Promise<boolean> {
    return this.redis.get(BLACKLIST_PREFIX + token).then((v) => v === '1');
  }

  async setupMfa(userId: string, email: string) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
    });
    if (!user) throw new UnauthorizedException('Usuário não encontrado');
    if (user.mfaEnabled) throw new BadRequestException('MFA já está ativado');
    const secret = speakeasy.generateSecret({
      name: `PHR (${email})`,
      length: 20,
    });
    await this.prisma.user.update({
      where: { id: userId },
      data: { mfaSecret: secret.base32 },
    });
    const otpauthUrl = speakeasy.otpauthURL({
      secret: secret.base32,
      label: email,
      issuer: 'PHR Saúde',
      encoding: 'base32',
    });
    const qrDataUrl = await QRCode.toDataURL(otpauthUrl);
    return { secret: secret.base32, qrDataUrl };
  }

  async verifyMfa(userId: string, code: string) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
    });
    if (!user || !user.mfaSecret) throw new BadRequestException('MFA não configurado');
    const valid = speakeasy.totp.verify({
      secret: user.mfaSecret,
      encoding: 'base32',
      token: code,
      window: 1,
    });
    if (!valid) throw new UnauthorizedException('Código inválido');
    await this.prisma.user.update({
      where: { id: userId },
      data: { mfaEnabled: true },
    });
    return { ok: true };
  }

  async disableMfa(userId: string, code: string) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
    });
    if (!user || !user.mfaSecret) throw new BadRequestException('MFA não configurado');
    const valid = speakeasy.totp.verify({
      secret: user.mfaSecret,
      encoding: 'base32',
      token: code,
      window: 1,
    });
    if (!valid) throw new UnauthorizedException('Código inválido');
    await this.prisma.user.update({
      where: { id: userId },
      data: { mfaEnabled: false, mfaSecret: null },
    });
    return { ok: true };
  }

  async requireMfa(userId: string): Promise<boolean> {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: { mfaEnabled: true },
    });
    return user?.mfaEnabled ?? false;
  }

  /** Verifica código TOTP do usuário (não altera estado). Usado para export e exclusão. */
  async verifyTotpCode(userId: string, code: string): Promise<boolean> {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: { mfaSecret: true },
    });
    if (!user?.mfaSecret) return false;
    return speakeasy.totp.verify({
      secret: user.mfaSecret,
      encoding: 'base32',
      token: code,
      window: 1,
    });
  }

  async forgotPassword(email: string) {
    const user = await this.prisma.user.findFirst({
      where: { email, deletedAt: null },
      select: { id: true, email: true, name: true },
    });
    if (!user) {
      return { ok: true };
    }
    const token = nodeCrypto.randomBytes(32).toString('hex');
    const redis = this.redis.getClient();
    await redis.setex(PASSWORD_RESET_PREFIX + token, PASSWORD_RESET_TTL, user.id);
    const baseUrl = this.config.get('FRONTEND_URL', 'http://localhost:3001').replace(/\/$/, '');
    const resetUrl = `${baseUrl}/auth/reset-password?token=${token}`;
    await this.email.queuePasswordReset(user.email, user.name ?? 'Usuário', resetUrl);
    return { ok: true };
  }

  async resetPassword(token: string, newPassword: string) {
    const redis = this.redis.getClient();
    const key = PASSWORD_RESET_PREFIX + token;
    const userId = await redis.get(key);
    if (!userId) {
      throw new UnauthorizedException('Link inválido ou expirado. Solicite uma nova redefinição.');
    }
    await redis.del(key);
    const passwordHash = await argon2.hash(newPassword, { type: argon2.argon2id });
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });
    const user = await this.prisma.user.findFirst({
      where: { id: userId },
      select: { email: true, name: true },
    });
    if (user) {
      await this.email.queueSecurityAlert(
        user.email,
        user.name ?? 'Usuário',
        'Sua senha foi redefinida com sucesso. Se não foi você, altere sua senha imediatamente.',
      );
    }
    return { ok: true };
  }

  private async issueTokens(userId: string, email: string) {
    const accessToken = this.jwt.sign(
      { sub: userId, email },
      { expiresIn: this.config.get('JWT_ACCESS_EXPIRES', '15m') },
    );
    const refreshToken = crypto.randomUUID();
    const redis = this.redis.getClient();
    await redis.setex(`refresh:${refreshToken}`, REFRESH_TTL_SECONDS, userId);
    return {
      accessToken,
      refreshToken,
      expiresIn: 900,
    };
  }
}
