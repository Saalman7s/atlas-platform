import { Controller, Get, Query } from '@nestjs/common';
import { ImagesQueryDto } from './dto/images-query.dto';
import { ImagesService } from './images.service';

@Controller('api/v1/images')
export class ImagesController {
  constructor(private readonly imagesService: ImagesService) {}

  @Get()
  async list(@Query() query: ImagesQueryDto) {
    return this.imagesService.list(query);
  }
}
