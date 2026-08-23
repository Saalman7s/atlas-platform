import { Controller, Get, Post, Body, Query, Res, NotFoundException } from '@nestjs/common';
import type { Response } from 'express';
import { ImagesQueryDto } from './dto/images-query.dto';
import { FetchUrlDto } from './dto/fetch-url.dto';
import { FetchUrlImgQueryDto } from './dto/fetch-url-img-query.dto';
import { ImagesService } from './images.service';

@Controller('api/v1/images')
export class ImagesController {
  constructor(private readonly imagesService: ImagesService) {}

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
}
