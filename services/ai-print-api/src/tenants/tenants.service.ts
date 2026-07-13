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
import { ExchangeRateService } from '../pricing/exchange-rate.service';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { UpdateTenantDto } from './dto/update-tenant.dto';
import { UpsertProviderConfigDto } from './dto/upsert-provider-config.dto';
import { UpsertExchangeRateConfigDto } from './dto/upsert-exchange-rate-config.dto';

const ALLOWED_PROVIDERS = Object.values(AiProvider) as string[];

@Injectable()
export class TenantsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly encryption: ProviderKeyEncryptionService,
    private readonly aiFallback: AiFallbackService,
    private readonly exchangeRate: ExchangeRateService,
  ) {}

  async list() {
    const tenants = await this.prisma.tenant.findMany({
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { orders: true } } },
    });
    // exchangeRateApiHeader holds ciphertext, not needed for the list view —
    // strip it here so it never leaves the server outside the dedicated
    // getExchangeRateConfig() endpoint (which returns the masked form).
    return tenants.map(({ exchangeRateApiHeader: _exchangeRateApiHeader, ...tenant }) => tenant);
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
    const { exchangeRateApiHeader: _exchangeRateApiHeader, ...rest } = tenant;
    return {
      ...rest,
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
        marginPercent: dto.marginPercent,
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
          costUsdStandard: dto.costUsdStandard,
          costUsdPremium: dto.costUsdPremium,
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
        costUsdStandard: dto.costUsdStandard,
        costUsdPremium: dto.costUsdPremium,
        isEnabled: dto.isEnabled ?? true,
      },
      update: {
        apiKey,
        model: dto.model,
        premiumModel: dto.premiumModel,
        costUsdStandard: dto.costUsdStandard,
        costUsdPremium: dto.costUsdPremium,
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

  async getExchangeRateConfig(tenantId: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { exchangeRateApiUrl: true, exchangeRateApiHeader: true, exchangeRateApiJsonPath: true },
    });
    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }
    const effective = tenant.exchangeRateApiUrl
      ? await this.exchangeRate.getEffectiveRate(tenantId)
      : null;
    const decodedHeader = tenant.exchangeRateApiHeader
      ? this.decodeApiHeader(this.encryption.decrypt(tenant.exchangeRateApiHeader))
      : null;
    return {
      apiUrl: tenant.exchangeRateApiUrl,
      apiKey: decodedHeader?.apiKey ? this.encryption.mask(decodedHeader.apiKey) : null,
      // Only set when the saved header isn't a plain Bearer token (i.e. someone
      // used the advanced/custom-header escape hatch) — the UI shows a raw
      // header field instead of the plain "کلید API" field in that case.
      apiHeader: decodedHeader && !decodedHeader.apiKey ? this.encryption.mask(decodedHeader.raw) : null,
      jsonPath: tenant.exchangeRateApiJsonPath,
      currentRateToman: effective?.source === 'tenant-api' ? effective.rateToman : null,
      currentRateUpdatedAt: effective?.source === 'tenant-api' ? effective.updatedAt : null,
    };
  }

  async upsertExchangeRateConfig(tenantId: string, dto: UpsertExchangeRateConfigDto) {
    await this.getById(tenantId);
    if (!dto.apiUrl) {
      throw new BadRequestException('apiUrl الزامی است');
    }

    const header = this.buildApiHeader(dto);
    await this.prisma.tenant.update({
      where: { id: tenantId },
      data: {
        exchangeRateApiUrl: dto.apiUrl,
        // Omitted apiKey/apiHeader on an update to an already-configured tenant
        // keeps the existing encrypted header unchanged (mirrors provider apiKey).
        ...(header ? { exchangeRateApiHeader: this.encryption.encrypt(header) } : {}),
        exchangeRateApiJsonPath: dto.jsonPath || null,
      },
    });

    await this.exchangeRate.refreshTenantRate(tenantId);
    return this.getExchangeRateConfig(tenantId);
  }

  async testExchangeRateConnection(tenantId: string, dto: UpsertExchangeRateConfigDto) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { exchangeRateApiHeader: true },
    });
    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    const apiUrl = dto.apiUrl;
    if (!apiUrl) {
      throw new BadRequestException('apiUrl الزامی است');
    }
    // A fresh key/header in the test form wins; otherwise fall back to the
    // already-saved (encrypted) header so "تست اتصال" works without retyping it.
    const apiHeader =
      this.buildApiHeader(dto) ??
      (tenant.exchangeRateApiHeader ? this.encryption.decrypt(tenant.exchangeRateApiHeader) : undefined);

    return this.exchangeRate.testConnection({ apiUrl, apiHeader, jsonPath: dto.jsonPath });
  }

  /** apiHeader (raw custom header) wins over apiKey (plain token → Bearer Authorization header). */
  private buildApiHeader(dto: UpsertExchangeRateConfigDto): string | undefined {
    if (dto.apiHeader) return dto.apiHeader;
    if (dto.apiKey) return `Authorization: Bearer ${dto.apiKey}`;
    return undefined;
  }

  private decodeApiHeader(raw: string): { apiKey: string | null; raw: string } {
    const match = raw.match(/^Authorization:\s*Bearer\s+(.+)$/i);
    return { apiKey: match ? match[1] : null, raw };
  }

  async deleteExchangeRateConfig(tenantId: string) {
    await this.getById(tenantId);
    await this.prisma.tenant.update({
      where: { id: tenantId },
      data: {
        exchangeRateApiUrl: null,
        exchangeRateApiHeader: null,
        exchangeRateApiJsonPath: null,
      },
    });
    return { tenantId };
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
