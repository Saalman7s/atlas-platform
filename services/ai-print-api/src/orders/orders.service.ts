import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { OrderStatus, Priority } from '@prisma/ai-print-client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { canTransition } from './order-status';

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreateOrderDto) {
    const tenant = await this.getOrCreateTenant(data.tenantSlug);

    return this.prisma.order.create({
      data: {
        tenantId: tenant.id,
        externalId: data.externalId,
        priority: data.priority ?? Priority.NORMAL,
        modelTier: data.modelTier ?? 'standard',
        services: data.services ?? [],
        customPrompt: data.customPrompt,
        outputCount: data.outputCount ?? 1,
        inputFileId: data.inputFileId,
      },
    });
  }

  async findById(id: string) {
    return this.prisma.order.findUnique({
      where: { id },
    });
  }

  async updateStatus(id: string, status: OrderStatus) {
    return this.prisma.order.update({
      where: { id },
      data: { status },
    });
  }

  /**
   * Move an order to `status` while enforcing the state machine
   * (see `order-status.ts`). Idempotent: transitioning to the current status
   * is a no-op. Throws on an invalid transition so callers surface a 400
   * instead of silently corrupting the lifecycle.
   */
  async transitionTo(
    id: string,
    status: OrderStatus,
    opts: { tenantId?: string } = {},
  ) {
    const order = await this.prisma.order.findFirst({
      where: { id, ...(opts.tenantId ? { tenantId: opts.tenantId } : {}) },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.status === status) {
      return order;
    }

    if (!canTransition(order.status, status)) {
      throw new BadRequestException(
        `Invalid order status transition: ${order.status} → ${status}`,
      );
    }

    return this.prisma.order.update({
      where: { id: order.id },
      data: { status },
    });
  }

  private async getOrCreateTenant(inputSlug?: string) {
    const slug = inputSlug ?? process.env['DEFAULT_TENANT_SLUG'] ?? 'default';
    const name = process.env['DEFAULT_TENANT_NAME'] ?? 'Default Tenant';

    const existingTenant = await this.prisma.tenant.findUnique({
      where: { slug },
    });

    if (existingTenant) {
      return existingTenant;
    }

    return this.prisma.tenant.create({
      data: {
        slug,
        name,
        apiToken: process.env['DEFAULT_TENANT_API_TOKEN'] ?? `token-${slug}`,
        webhookSecret:
          process.env['DEFAULT_TENANT_WEBHOOK_SECRET'] ?? `webhook-${slug}`,
      },
    });
  }
}
