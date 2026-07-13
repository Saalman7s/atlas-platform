import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { CurrentTenant } from '../auth/current-tenant.decorator';
import { TenantAuthGuard } from '../auth/tenant-auth.guard';
import { UpdateExchangeRateDto } from './dto/update-exchange-rate.dto';
import { UpdateMarginDto } from './dto/update-margin.dto';
import { UpdateWpSettingsDto } from './dto/update-wp-settings.dto';
import { WpSettingsService } from './wp-settings.service';

@Controller('api/v1/wp/settings')
@UseGuards(TenantAuthGuard)
export class WpSettingsController {
  constructor(private readonly wpSettingsService: WpSettingsService) {}

  @Get()
  async getSettings(@CurrentTenant() tenant: { id: string }) {
    return this.wpSettingsService.getProviderSettings(tenant.id);
  }

  @Put()
  async updateSettings(
    @CurrentTenant() tenant: { id: string },
    @Body() body: UpdateWpSettingsDto,
  ) {
    return this.wpSettingsService.updateProviderSettings(tenant.id, body);
  }

  @Get('exchange-rate')
  async getExchangeRate(@CurrentTenant() tenant: { id: string }) {
    return this.wpSettingsService.getExchangeRate(tenant.id);
  }

  @Put('exchange-rate')
  async updateExchangeRate(
    @CurrentTenant() tenant: { id: string },
    @Body() body: UpdateExchangeRateDto,
  ) {
    return this.wpSettingsService.setManualExchangeRate(tenant.id, body.rateToman ?? null);
  }

  @Get('margin')
  async getMargin(@CurrentTenant() tenant: { id: string }) {
    return this.wpSettingsService.getMargin(tenant.id);
  }

  @Put('margin')
  async updateMargin(
    @CurrentTenant() tenant: { id: string },
    @Body() body: UpdateMarginDto,
  ) {
    return this.wpSettingsService.setMargin(tenant.id, body.marginPercent ?? null);
  }
}
