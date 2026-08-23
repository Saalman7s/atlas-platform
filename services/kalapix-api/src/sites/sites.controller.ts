import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { SitesService } from './sites.service';
import { CreateSiteDto } from './dto/create-site.dto';
import { UpdateSiteDto } from './dto/update-site.dto';

type UploadedImageFile = { buffer: Buffer; mimetype: string; originalname: string };

@Controller('api/v1/sites')
export class SitesController {
  constructor(private readonly sitesService: SitesService) {}

  @Post()
  async create(@Body() dto: CreateSiteDto) {
    return this.sitesService.create(dto);
  }

  @Get()
  async list() {
    return this.sitesService.list();
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.sitesService.findOne(id);
  }

  @Patch(':id')
  async update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateSiteDto) {
    return this.sitesService.update(id, dto);
  }

  @Post(':id/test')
  async test(@Param('id', ParseIntPipe) id: number) {
    return this.sitesService.testConnection(id);
  }

  @Post(':id/sync')
  async sync(@Param('id', ParseIntPipe) id: number) {
    return this.sitesService.enqueueSiteSync(id);
  }

  @Post(':id/sync/outdated')
  async markOutdated(@Param('id', ParseIntPipe) id: number) {
    return this.sitesService.markOutdated(id);
  }

  @Post(':id/sync/reset-timeouts')
  async resetTimeouts(@Param('id', ParseIntPipe) id: number) {
    return this.sitesService.resetTimeouts(id);
  }

  @Post(':id/sync/pre-check')
  async preCheck(@Param('id', ParseIntPipe) id: number) {
    return this.sitesService.enqueuePreCheck(id);
  }

  @Post(':id/placeholder')
  @UseInterceptors(
    FileInterceptor('file', {
      fileFilter: (_req, file, cb) => cb(null, file.mimetype.startsWith('image/')),
      limits: { fileSize: Number(process.env['UPLOAD_MAX_FILE_BYTES'] ?? 10 * 1024 * 1024) },
    }),
  )
  async setPlaceholder(@Param('id', ParseIntPipe) id: number, @UploadedFile() file?: UploadedImageFile) {
    if (!file) throw new BadRequestException('File field is required');
    return this.sitesService.setPlaceholder(id, file);
  }

  @Post(':id/import')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: Number(process.env['UPLOAD_MAX_FILE_BYTES'] ?? 20 * 1024 * 1024) },
    }),
  )
  async importExcel(@Param('id', ParseIntPipe) id: number, @UploadedFile() file?: UploadedImageFile) {
    if (!file) throw new BadRequestException('File field is required');
    return this.sitesService.importExcel(id, file);
  }
}
