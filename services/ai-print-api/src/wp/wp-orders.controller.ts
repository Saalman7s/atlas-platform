import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentTenant } from '../auth/current-tenant.decorator';
import { TenantAuthGuard } from '../auth/tenant-auth.guard';
import { CreateWpOrderDto } from './dto/create-wp-order.dto';
import { WpOrdersService } from './wp-orders.service';

type UploadedImageFile = {
  buffer: Buffer;
  size: number;
  mimetype: string;
  originalname: string;
};

@Controller('api/v1/orders')
@UseGuards(TenantAuthGuard)
export class WpOrdersController {
  constructor(private readonly wpOrdersService: WpOrdersService) {}

  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      fileFilter: (_req, file, cb) => {
        cb(null, file.mimetype.startsWith('image/'));
      },
      limits: {
        fileSize: Number(process.env['UPLOAD_MAX_FILE_BYTES'] ?? 25 * 1024 * 1024),
      },
    }),
  )
  async uploadInput(
    @CurrentTenant() tenant: { id: string; slug: string },
    @UploadedFile() file?: UploadedImageFile,
  ) {
    if (!file) {
      throw new BadRequestException('File field is required');
    }

    return this.wpOrdersService.uploadInputImage(tenant, file);
  }

  @Post()
  async submitOrder(
    @CurrentTenant() tenant: { id: string; slug: string },
    @Body() body: CreateWpOrderDto,
  ) {
    return this.wpOrdersService.submitOrder(tenant, body);
  }

  @Get(':id')
  async getStatus(
    @CurrentTenant() tenant: { id: string },
    @Param('id') id: string,
  ) {
    return this.wpOrdersService.getOrderStatus(tenant, id);
  }

  @Post(':id/paid')
  async markPaid(
    @CurrentTenant() tenant: { id: string },
    @Param('id') id: string,
  ) {
    return this.wpOrdersService.markPaid(tenant, id);
  }

  @Post(':id/release')
  async releaseHq(
    @CurrentTenant() tenant: { id: string },
    @Param('id') id: string,
  ) {
    return this.wpOrdersService.releaseHq(tenant, id);
  }

  @Post(':id/cancel')
  async cancelOrder(
    @CurrentTenant() tenant: { id: string },
    @Param('id') id: string,
  ) {
    return this.wpOrdersService.cancelOrder(tenant, id);
  }

  @Post(':id/retry')
  async retryOrder(
    @CurrentTenant() tenant: { id: string },
    @Param('id') id: string,
  ) {
    return this.wpOrdersService.retryOrder(tenant, id);
  }

  @Post(':id/complete')
  async markCompleted(
    @CurrentTenant() tenant: { id: string },
    @Param('id') id: string,
  ) {
    return this.wpOrdersService.markCompleted(tenant, id);
  }
}
