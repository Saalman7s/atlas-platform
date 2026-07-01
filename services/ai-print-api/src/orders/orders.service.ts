import { Injectable } from '@nestjs/common';
import { OrderStatus, Priority } from '@prisma/ai-print-client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrderDto } from './dto/create-order.dto';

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
