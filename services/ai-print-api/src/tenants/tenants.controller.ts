import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { AdminAuthGuard } from '../auth/admin-auth.guard';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { UpdateTenantDto } from './dto/update-tenant.dto';
import { UpsertProviderConfigDto } from './dto/upsert-provider-config.dto';
import { UpsertExchangeRateConfigDto } from './dto/upsert-exchange-rate-config.dto';
import { TenantsService } from './tenants.service';

@Controller('api/v1/tenants')
@UseGuards(AdminAuthGuard)
export class TenantsController {
  constructor(private readonly tenantsService: TenantsService) {}

  @Get()
  async list() {
    return { success: true, data: await this.tenantsService.list() };
  }

  @Post()
  async create(@Body() dto: CreateTenantDto) {
    return { success: true, data: await this.tenantsService.create(dto) };
  }

  @Get(':id')
  async getById(@Param('id') id: string) {
    return { success: true, data: await this.tenantsService.getById(id) };
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateTenantDto) {
    return { success: true, data: await this.tenantsService.update(id, dto) };
  }

  @Delete(':id')
  async delete(@Param('id') id: string) {
    return { success: true, data: await this.tenantsService.delete(id) };
  }

  @Post(':id/rotate-token')
  async rotateToken(@Param('id') id: string) {
    return {
      success: true,
      data: await this.tenantsService.rotateToken(id),
    };
  }

  @Get(':id/providers')
  async listProviders(@Param('id') id: string) {
    return {
      success: true,
      data: await this.tenantsService.listProviderConfigs(id),
    };
  }

  @Put(':id/providers/:provider')
  async upsertProvider(
    @Param('id') id: string,
    @Param('provider') provider: string,
    @Body() dto: UpsertProviderConfigDto,
  ) {
    return {
      success: true,
      data: await this.tenantsService.upsertProviderConfig(
        id,
        provider,
        dto,
      ),
    };
  }

  @Post(':id/providers/:provider/test')
  async testProvider(
    @Param('id') id: string,
    @Param('provider') provider: string,
  ) {
    return {
      success: true,
      data: await this.tenantsService.testProviderConnection(id, provider),
    };
  }

  @Delete(':id/providers/:provider')
  async deleteProvider(
    @Param('id') id: string,
    @Param('provider') provider: string,
  ) {
    return {
      success: true,
      data: await this.tenantsService.deleteProviderConfig(id, provider),
    };
  }

  @Get(':id/exchange-rate')
  async getExchangeRateConfig(@Param('id') id: string) {
    return {
      success: true,
      data: await this.tenantsService.getExchangeRateConfig(id),
    };
  }

  @Put(':id/exchange-rate')
  async upsertExchangeRateConfig(
    @Param('id') id: string,
    @Body() dto: UpsertExchangeRateConfigDto,
  ) {
    return {
      success: true,
      data: await this.tenantsService.upsertExchangeRateConfig(id, dto),
    };
  }

  @Post(':id/exchange-rate/test')
  async testExchangeRateConnection(
    @Param('id') id: string,
    @Body() dto: UpsertExchangeRateConfigDto,
  ) {
    return {
      success: true,
      data: await this.tenantsService.testExchangeRateConnection(id, dto),
    };
  }

  @Delete(':id/exchange-rate')
  async deleteExchangeRateConfig(@Param('id') id: string) {
    return {
      success: true,
      data: await this.tenantsService.deleteExchangeRateConfig(id),
    };
  }
}
