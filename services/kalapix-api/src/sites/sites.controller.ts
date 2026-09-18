import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { SitesService } from './sites.service';
import { CreateSiteDto } from './dto/create-site.dto';
import { UpdateSiteDto } from './dto/update-site.dto';
import { TestConnectionDto } from './dto/test-connection.dto';
import { ImageFetchDto } from './dto/image-fetch.dto';
import { LimitDto } from './dto/limit-query.dto';
import { SyncSiteDto } from './dto/sync-site.dto';
import { SyncPreviewQueryDto } from './dto/sync-preview-query.dto';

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

  @Post('test-connection')
  async testConnectionForm(@Body() dto: TestConnectionDto) {
    return this.sitesService.testConnectionForm(dto);
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.sitesService.findOne(id);
  }

  @Get(':id/log')
  async log(@Param('id', ParseIntPipe) id: number) {
    return this.sitesService.getLog(id);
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
  async sync(@Param('id', ParseIntPipe) id: number, @Body() dto: SyncSiteDto) {
    return this.sitesService.enqueueSiteSync(id, dto);
  }

  @Get(':id/sync/preview')
  async syncPreview(@Param('id', ParseIntPipe) id: number, @Query() dto: SyncPreviewQueryDto) {
    return this.sitesService.previewSiteSync(id, dto);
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

  @Post(':id/sync/image-fetch')
  async imageFetch(@Param('id', ParseIntPipe) id: number, @Body() dto: ImageFetchDto) {
    return this.sitesService.enqueueImageFetch(id, dto);
  }

  @Post(':id/sync/snapp-fetch')
  async snappFetch(@Param('id', ParseIntPipe) id: number, @Body() dto: LimitDto) {
    return this.sitesService.enqueueSnappFetch(id, dto);
  }

  @Post(':id/sync/wecobox-bulk-approval')
  async wecoboxBulkApproval(@Param('id', ParseIntPipe) id: number, @Body() dto: LimitDto) {
    return this.sitesService.enqueueWecoboxBulkApproval(id, dto);
  }

  @Post(':id/sync/cancel')
  async cancelFetchJobs(@Param('id', ParseIntPipe) id: number) {
    return this.sitesService.cancelFetchJobs(id);
  }

  @Post(':id/sync/fetch-wp-ids')
  async fetchWpProductIds(@Param('id', ParseIntPipe) id: number) {
    return this.sitesService.enqueueFetchWpProductIds(id);
  }

  @Post(':id/sync/categorize-products')
  async categorizeProducts(@Param('id', ParseIntPipe) id: number, @Body() dto: LimitDto) {
    return this.sitesService.enqueueCategorizeProducts(id, dto);
  }

  @Get(':id/sync/categorization-coverage')
  async categorizationCoverage(@Param('id', ParseIntPipe) id: number) {
    return this.sitesService.categorizationCoverage(id);
  }

  @Post(':id/sync/map-categories')
  async mapSiteCategories(@Param('id', ParseIntPipe) id: number) {
    return this.sitesService.enqueueMapSiteCategories(id);
  }

  @Post(':id/sync/sync-category-tree')
  async syncCategoryTreeToWc(@Param('id', ParseIntPipe) id: number) {
    return this.sitesService.enqueueSyncCategoryTreeToWc(id);
  }

  @Get(':id/sync/plan-wc-sync')
  async planWcSync(@Param('id', ParseIntPipe) id: number) {
    return this.sitesService.planWcSync(id);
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
