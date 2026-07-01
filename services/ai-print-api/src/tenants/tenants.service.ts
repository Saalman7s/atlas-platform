import { randomBytes } from 'crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AiProvider } from '@aipp/core';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { UpdateTenantDto } from './dto/update-tenant.dto';
import { UpsertProviderConfigDto } from './dto/upsert-provider-config.dto';

const ALLOWED_PROVIDERS = Object.values(AiProvider) as string[];

@Injectable()
export class TenantsService {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    return this.prisma.tenant.findMany({
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { orders: true } } },
    });
  }

  async getById(id: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id },
      include: {
        providerConfigs: true,
        _count: { select: { orders: true } },
      },
    });
    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }
    return tenant;
  }

  async create(dto: CreateTenantDto) {
    const existing = await this.prisma.tenant.findUnique({
      where: { slug: dto.slug },
    });
    if (existing) {
      throw new ConflictException('Tenant slug already in use');
    }

    const apiToken = randomBytes(24).toString('hex');
    const webhookSecret = randomBytes(24).toString('hex');

    return this.prisma.tenant.create({
      data: {
        name: dto.name,
        slug: dto.slug,
        webhookUrl: dto.webhookUrl,
        apiToken,
        webhookSecret,
      },
    });
  }

  async update(id: string, dto: UpdateTenantDto) {
    await this.getById(id);
    return this.prisma.tenant.update({
      where: { id },
      data: {
        name: dto.name,
        webhookUrl: dto.webhookUrl,
        isActive: dto.isActive,
        defaultProvider: dto.defaultProvider,
      },
    });
  }

  async delete(id: string) {
    await this.getById(id);
    await this.prisma.tenant.delete({ where: { id } });
    return { id };
  }

  async rotateToken(id: string) {
    await this.getById(id);
    const apiToken = randomBytes(24).toString('hex');
    await this.prisma.tenant.update({ where: { id }, data: { apiToken } });
    return { apiToken };
  }

  async listProviderConfigs(tenantId: string) {
    await this.getById(tenantId);
    return this.prisma.tenantProviderConfig.findMany({ where: { tenantId } });
  }

  async upsertProviderConfig(
    tenantId: string,
    provider: string,
    dto: UpsertProviderConfigDto,
  ) {
    await this.getById(tenantId);
    this.assertValidProvider(provider);

    return this.prisma.tenantProviderConfig.upsert({
      where: { tenantId_provider: { tenantId, provider } },
      create: {
        tenantId,
        provider,
        apiKey: dto.apiKey,
        model: dto.model,
        premiumModel: dto.premiumModel,
        isEnabled: dto.isEnabled ?? true,
      },
      update: {
        apiKey: dto.apiKey,
        model: dto.model,
        premiumModel: dto.premiumModel,
        isEnabled: dto.isEnabled ?? true,
      },
    });
  }

  async deleteProviderConfig(tenantId: string, provider: string) {
    await this.getById(tenantId);
    await this.prisma.tenantProviderConfig.delete({
      where: { tenantId_provider: { tenantId, provider } },
    });
    return { tenantId, provider };
  }

  private assertValidProvider(provider: string): void {
    if (!ALLOWED_PROVIDERS.includes(provider)) {
      throw new BadRequestException(`Unknown provider: ${provider}`);
    }
  }
}
