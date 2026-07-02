import { randomBytes } from 'crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AiProvider } from '@aipp/core';
import { TenantProviderConfig } from '@prisma/ai-print-client';
import { AiFallbackService } from '../ai/ai-fallback.service';
import { PrismaService } from '../prisma/prisma.service';
import { ProviderKeyEncryptionService } from '../common/provider-key-encryption.service';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { UpdateTenantDto } from './dto/update-tenant.dto';
import { UpsertProviderConfigDto } from './dto/upsert-provider-config.dto';

const ALLOWED_PROVIDERS = Object.values(AiProvider) as string[];

@Injectable()
export class TenantsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly encryption: ProviderKeyEncryptionService,
    private readonly aiFallback: AiFallbackService,
  ) {}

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
    return {
      ...tenant,
      providerConfigs: tenant.providerConfigs.map((c) => this.maskConfig(c)),
    };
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
    const configs = await this.prisma.tenantProviderConfig.findMany({ where: { tenantId } });
    return configs.map((c) => this.maskConfig(c));
  }

  async upsertProviderConfig(
    tenantId: string,
    provider: string,
    dto: UpsertProviderConfigDto,
  ) {
    await this.getById(tenantId);
    this.assertValidProvider(provider);

    if (!dto.apiKey) {
      // No new key supplied (e.g. toggling isEnabled) — keep the existing encrypted value.
      const existing = await this.prisma.tenantProviderConfig.findUnique({
        where: { tenantId_provider: { tenantId, provider } },
      });
      if (!existing) {
        throw new BadRequestException('apiKey الزامی است');
      }
      const updated = await this.prisma.tenantProviderConfig.update({
        where: { tenantId_provider: { tenantId, provider } },
        data: {
          model: dto.model,
          premiumModel: dto.premiumModel,
          isEnabled: dto.isEnabled ?? true,
        },
      });
      return this.maskConfig(updated);
    }

    const apiKey = this.encryption.encrypt(dto.apiKey);
    const config = await this.prisma.tenantProviderConfig.upsert({
      where: { tenantId_provider: { tenantId, provider } },
      create: {
        tenantId,
        provider,
        apiKey,
        model: dto.model,
        premiumModel: dto.premiumModel,
        isEnabled: dto.isEnabled ?? true,
      },
      update: {
        apiKey,
        model: dto.model,
        premiumModel: dto.premiumModel,
        isEnabled: dto.isEnabled ?? true,
      },
    });
    return this.maskConfig(config);
  }

  async testProviderConnection(tenantId: string, provider: string) {
    await this.getById(tenantId);
    this.assertValidProvider(provider);

    const config = await this.prisma.tenantProviderConfig.findUnique({
      where: { tenantId_provider: { tenantId, provider } },
    });
    if (!config) {
      throw new NotFoundException('کلید این پرووایدر برای تننت ثبت نشده است');
    }

    const apiKey = this.encryption.decrypt(config.apiKey);
    return this.aiFallback.testConnection(provider, apiKey);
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

  /** Never return the raw decrypted key — only a masked preview for the UI. */
  private maskConfig(config: TenantProviderConfig) {
    return {
      ...config,
      apiKey: this.encryption.mask(this.encryption.decrypt(config.apiKey)),
    };
  }
}
