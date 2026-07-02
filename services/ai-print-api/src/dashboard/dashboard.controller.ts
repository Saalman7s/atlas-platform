import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { CurrentTenant } from '../auth/current-tenant.decorator';
import { TenantAuthGuard } from '../auth/tenant-auth.guard';
import { DashboardService } from './dashboard.service';

@Controller('api/v1/dashboard')
@UseGuards(TenantAuthGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('orders')
  async orders(
    @CurrentTenant() tenant: { id: string },
    @Query('limit') limit = '20',
  ) {
    return {
      success: true,
      data: await this.dashboardService.getOrders(tenant.id, Number(limit)),
    };
  }

  @Get('jobs')
  async jobs(
    @CurrentTenant() tenant: { id: string },
    @Query('limit') limit = '20',
  ) {
    return {
      success: true,
      data: await this.dashboardService.getJobs(tenant.id, Number(limit)),
    };
  }

  @Get('providers/health')
  async providers(@CurrentTenant() tenant: { id: string }) {
    return {
      success: true,
      data: await this.dashboardService.getProviderHealth(tenant.id),
    };
  }

  @Get('orders-timeseries')
  async ordersTimeseries(
    @CurrentTenant() tenant: { id: string },
    @Query('days') days = '30',
  ) {
    return {
      success: true,
      data: await this.dashboardService.getOrdersTimeseries(tenant.id, Number(days)),
    };
  }

  @Get('analytics')
  async analytics(@CurrentTenant() tenant: { id: string }) {
    return {
      success: true,
      data: await this.dashboardService.getAnalytics(tenant.id),
    };
  }

  @Get('metrics')
  async metrics(@CurrentTenant() tenant: { id: string }) {
    return {
      success: true,
      data: await this.dashboardService.getOperationalMetrics(tenant.id),
    };
  }
}
