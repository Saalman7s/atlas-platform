import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { TenantAuthGuard } from '../auth/tenant-auth.guard';
import { CurrentTenant } from '../auth/current-tenant.decorator';
import type { AuthTenant } from '../auth/current-tenant.decorator';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrdersService } from './orders.service';

@Controller('api/v1/internal/orders')
@UseGuards(TenantAuthGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  async createOrder(
    @Body() body: CreateOrderDto,
    @CurrentTenant() tenant: AuthTenant,
  ) {
    return this.ordersService.create({ ...body, tenantSlug: tenant.slug });
  }

  @Get(':id')
  async getOrder(@Param('id') id: string) {
    return this.ordersService.findById(id);
  }
}
