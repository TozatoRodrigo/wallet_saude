import { Controller, Post, Body, UseGuards, Req } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshDto } from './dto/refresh.dto';
import { MfaVerifyDto } from './dto/mfa-verify.dto';
import { MfaConfirmLoginDto } from './dto/mfa-confirm-login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ConfirmEmailDto } from './dto/confirm-email.dto';
import { JwtAuthGuard } from './jwt-auth.guard';
import { CurrentUser } from './current-user.decorator';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  async register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Post('login')
  @Throttle({ short: { limit: 5, ttl: 15000 } })
  async login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Post('refresh')
  async refresh(@Body() dto: RefreshDto) {
    return this.auth.refresh(dto.refreshToken);
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async logout(@Req() req: { headers: { authorization?: string }; user?: { accessToken?: string } }) {
    const token = req.user?.accessToken ?? req.headers.authorization?.replace('Bearer ', '');
    if (token) await this.auth.logout(token);
    return { ok: true };
  }

  @Post('mfa/setup')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async mfaSetup(@CurrentUser('userId') userId: string, @CurrentUser('email') email: string) {
    return this.auth.setupMfa(userId, email ?? '');
  }

  @Post('mfa/verify')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async mfaVerify(@CurrentUser('userId') userId: string, @Body() dto: MfaVerifyDto) {
    return this.auth.verifyMfa(userId, dto.code);
  }

  @Post('mfa/disable')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async mfaDisable(@CurrentUser('userId') userId: string, @Body() dto: MfaVerifyDto) {
    return this.auth.disableMfa(userId, dto.code);
  }

  @Post('mfa/confirm-login')
  @Throttle({ short: { limit: 5, ttl: 60000 } })
  async mfaConfirmLogin(@Body() dto: MfaConfirmLoginDto) {
    return this.auth.confirmMfaLogin(dto.mfaPendingToken, dto.code);
  }

  @Post('forgot-password')
  @Throttle({ short: { limit: 3, ttl: 60000 } })
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.auth.forgotPassword(dto.email);
  }

  @Post('reset-password')
  @Throttle({ short: { limit: 5, ttl: 60000 } })
  async resetPassword(@Body() dto: ResetPasswordDto) {
    return this.auth.resetPassword(dto.token, dto.newPassword);
  }

  @Post('confirm-email')
  async confirmEmail(@Body() dto: ConfirmEmailDto) {
    return this.auth.confirmEmail(dto.token);
  }
}
