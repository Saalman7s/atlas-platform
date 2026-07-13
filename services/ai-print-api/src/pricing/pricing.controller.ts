import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { Priority } from '@prisma/ai-print-client';
import { CurrentTenant } from '../auth/current-tenant.decorator';
import { TenantAuthGuard } from '../auth/tenant-auth.guard';
import { PricingService } from './pricing.service';

@Controller('api/v1/pricing')
@UseGuards(TenantAuthGuard)
export class PricingController {
  constructor(private readonly pricingService: PricingService) {}

  @Get('calculate')
  async calculate(
    @CurrentTenant() tenant: { id: string },
    @Query('services') services = '',
    @Query('priority') priority: Priority = Priority.NORMAL,
    @Query('modelTier') modelTier?: 'standard' | 'premium',
    @Query('provider') provider?: string,
    @Query('outputCount') outputCount = '1',
    @Query('includeHq') includeHq = 'true',
  ) {
    const serviceList = services
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);

    const result = await this.pricingService.calculate({
      tenantId: tenant.id,
      services: serviceList,
      priority,
      modelTier,
      provider,
      outputCount: Number(outputCount),
      includeHq: includeHq !== 'false',
    });

    return {
      success: true,
      data: result,
    };
  }
}
