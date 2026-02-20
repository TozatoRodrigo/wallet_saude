import { Controller, Get, Post, Delete, Param, Body, UseGuards, Res } from '@nestjs/common';
import { Response } from 'express';
import { ShareService } from './share.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';

@Controller('share')
export class ShareController {
  constructor(private readonly share: ShareService) {}

  @Post('link')
  @UseGuards(JwtAuthGuard)
  createLink(
    @CurrentUser('userId') userId: string,
    @Body() body: { documentId: string; expiresInHours?: number; maxViews?: number },
  ) {
    return this.share.createLink(
      userId,
      body.documentId,
      body.expiresInHours ?? 24,
      body.maxViews ?? 10,
    );
  }

  @Get(':token/file')
  async getFileByToken(@Param('token') token: string, @Res() res: Response) {
    const { buffer, mimeType } = await this.share.getFileByToken(token);
    res.setHeader('Content-Type', mimeType);
    res.send(buffer);
  }

  @Get(':token')
  getByToken(@Param('token') token: string) {
    return this.share.getByToken(token);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  revoke(@CurrentUser('userId') userId: string, @Param('id') id: string) {
    return this.share.revoke(userId, id);
  }
}