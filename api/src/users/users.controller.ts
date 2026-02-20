import { Controller, Get, Patch, Delete, Post, Body, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { UsersService } from './users.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { MfaCodeDto } from './dto/mfa-code.dto';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('me')
  getMe(@CurrentUser('userId') userId: string) {
    return this.users.getMe(userId);
  }

  @Patch('me')
  updateMe(@CurrentUser('userId') userId: string, @Body() dto: UpdateUserDto) {
    return this.users.updateMe(userId, dto);
  }

  @Delete('me')
  deleteMe(@CurrentUser('userId') userId: string, @Body() dto: MfaCodeDto) {
    return this.users.deleteMe(userId, dto.code);
  }

  @Post('me/export')
  exportMe(@CurrentUser('userId') userId: string, @Body() dto: MfaCodeDto) {
    return this.users.exportData(userId, dto.code);
  }
}