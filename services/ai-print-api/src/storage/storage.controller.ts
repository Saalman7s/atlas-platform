import { Controller, Get } from '@nestjs/common';
import { MinioService } from './minio.service';

@Controller('storage')
export class StorageController {
  constructor(private readonly minioService: MinioService) {}

  @Get('health')
  async health() {
    return this.minioService.health();
  }
}
