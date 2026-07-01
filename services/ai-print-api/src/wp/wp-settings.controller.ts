import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { CurrentTenant } from '../auth/current-tenant.decorator';
import { TenantAuthGuard } from '../auth/tenant-auth.guard';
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
}
