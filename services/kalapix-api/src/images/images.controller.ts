import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { ImagesQueryDto } from './dto/images-query.dto';
import { FetchUrlDto } from './dto/fetch-url.dto';
import { FetchUrlImgQueryDto } from './dto/fetch-url-img-query.dto';
import { UnverifiedImagesQueryDto } from './dto/unverified-query.dto';
import { VerifyImageDto } from './dto/verify-image.dto';
import { CreateImageDto } from './dto/create-image.dto';
import { ImagesService } from './images.service';

type UploadedImageFile = { buffer: Buffer; mimetype: string; originalname: string };

@Controller('api/v1/images')
export class ImagesController {
  constructor(private readonly imagesService: ImagesService) {}

  @Get('unverified')
  async unverified(@Query() query: UnverifiedImagesQueryDto) {
    return this.imagesService.listUnverified(query);
  }

  @Get()
  async list(@Query() query: ImagesQueryDto) {
    return this.imagesService.list(query);
  }

  @Post('fetch-url')
  async fetchUrl(@Body() dto: FetchUrlDto) {
    return this.imagesService.fetchUrlPreview(dto.url);
  }

  @Get('fetch-url-img')
  async fetchUrlImg(@Query() query: FetchUrlImgQueryDto, @Res() res: Response) {
    const result = await this.imagesService.fetchUrlImageBytes(query.url);
    if (!result) throw new NotFoundException('دریافت تصویر ناموفق بود');
    res.setHeader('Content-Type', result.mime);
    res.send(result.buffer);
  }

  @Post(':id/verify')
  async verify(@Param('id', ParseIntPipe) id: number, @Body() dto: VerifyImageDto) {
    return this.imagesService.verify(id, dto.action ?? 'verify', dto.barcode);
  }

  @Post(':id/replace')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: Number(process.env['UPLOAD_MAX_FILE_BYTES'] ?? 10 * 1024 * 1024) },
    }),
  )
  async replace(
    @Param('id', ParseIntPipe) id: number,
    @Body('slot') slot: string,
    @UploadedFile() file?: UploadedImageFile,
  ) {
    if (!file) throw new BadRequestException('File field is required');
    return this.imagesService.replace(id, file, slot ?? '1');
  }

  /**
   * Creates a new image for a barcode that currently has none.
   * Accepts either a multipart `file` field (takes precedence) or a `url`
   * body field. Rejects with 400 if an image already exists — use
   * `POST /:id/replace` instead.
   */
  @Post()
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: Number(process.env['UPLOAD_MAX_FILE_BYTES'] ?? 12 * 1024 * 1024) },
    }),
  )
  async create(
    @Body() dto: CreateImageDto,
    @UploadedFile() file?: UploadedImageFile,
  ) {
    return this.imagesService.create(dto.barcode, file, dto.url);
  }
}
