import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Res,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { DocumentsService } from './documents.service';

@Controller('documents')
@UseGuards(JwtAuthGuard)
export class DocumentsController {
  constructor(private readonly documents: DocumentsService) {}

  @Post()
  @UseInterceptors(FileInterceptor('file'))
  async create(
    @CurrentUser('userId') userId: string,
    @Body() body: { categoryId: string; title: string; description?: string },
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file?.buffer) {
      throw new Error('Arquivo é obrigatório');
    }
    return this.documents.create(userId, body.categoryId, body.title, {
      buffer: file.buffer,
      mimetype: file.mimetype,
      size: file.size,
    }, body.description);
  }

  @Get()
  findAll(@CurrentUser('userId') userId: string, @Query('categoryId') categoryId?: string) {
    return this.documents.findAll(userId, categoryId);
  }

  @Get(':id')
  findOne(@CurrentUser('userId') userId: string, @Param('id') id: string) {
    return this.documents.findOne(userId, id);
  }

  @Get(':id/file')
  async getFile(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
    @Res() res: Response,
  ) {
    const { buffer, mimeType } = await this.documents.getFileBuffer(userId, id);
    res.setHeader('Content-Type', mimeType);
    res.send(buffer);
  }

  @Delete(':id')
  delete(@CurrentUser('userId') userId: string, @Param('id') id: string) {
    return this.documents.delete(userId, id);
  }
}