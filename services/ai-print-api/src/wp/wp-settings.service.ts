import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ProviderKeyEncryptionService } from '../common/provider-key-encryption.service';
import { ExchangeRateService } from '../pricing/exchange-rate.service';
import { UpdateWpSettingsDto } from './dto/update-wp-settings.dto';

@Injectable()
export class WpSettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly encryption: ProviderKeyEncryptionService,
    private readonly exchangeRate: ExchangeRateService,
  ) {}

  async updateProviderSettings(
    tenantId: string,
    dto: UpdateWpSettingsDto,
  ) {
    const apiKey = this.encryption.encrypt(dto.apiKey);
    await this.prisma.tenantProviderConfig.upsert({
      where: { tenantId_provider: { tenantId, provider: dto.provider } },
      create: {
        tenantId,
        provider: dto.provider,
        apiKey,
        model: dto.standardModel ?? null,
        premiumModel: dto.premiumModel ?? null,
        costUsdStandard: dto.costUsdStandard ?? null,
        costUsdPremium: dto.costUsdPremium ?? null,
        isEnabled: true,
      },
      update: {
        apiKey,
        model: dto.standardModel ?? undefined,
        premiumModel: dto.premiumModel ?? undefined,
        costUsdStandard: dto.costUsdStandard ?? undefined,
        costUsdPremium: dto.costUsdPremium ?? undefined,
        isEnabled: true,
      },
    });

    await this.prisma.tenant.update({
      where: { id: tenantId },
      data: { defaultProvider: dto.provider },
    });

    return { success: true, data: { provider: dto.provider } };
  }

  async getProviderSettings(tenantId: string) {
    const [tenant, configs] = await Promise.all([
      this.prisma.tenant.findUnique({
        where: { id: tenantId },
        select: { defaultProvider: true },
      }),
      this.prisma.tenantProviderConfig.findMany({
        where: { tenantId },
        select: {
          provider: true,
          model: true,
          premiumModel: true,
          costUsdStandard: true,
          costUsdPremium: true,
          isEnabled: true,
        },
      }),
    ]);

    return {
      success: true,
      data: {
        defaultProvider: tenant?.defaultProvider ?? 'gapgpt',
        providers: configs,
      },
    };
  }

  async getExchangeRate(tenantId: string) {
    const rate = await this.exchangeRate.getEffectiveRate(tenantId);
    return { success: true, data: rate };
  }

  /** `rateToman: null` clears the tenant override and falls back to the auto-fetched global rate. */
  async setManualExchangeRate(tenantId: string, rateToman: number | null) {
    await this.exchangeRate.setManualRate(tenantId, rateToman);
    const rate = await this.exchangeRate.getEffectiveRate(tenantId);
    return { success: true, data: rate };
  }

  async getMargin(tenantId: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { marginPercent: true },
    });
    const defaultMarginPercent = Number(process.env['AIPP_PRICING_MARGIN_PERCENT'] ?? 30);
    return {
      success: true,
      data: {
        marginPercent: tenant?.marginPercent ?? defaultMarginPercent,
        isDefault: tenant?.marginPercent == null,
      },
    };
  }

  /** `marginPercent: null` clears the tenant override and falls back to the platform-wide env default. */
  async setMargin(tenantId: string, marginPercent: number | null) {
    await this.prisma.tenant.update({
      where: { id: tenantId },
      data: { marginPercent },
    });
    return this.getMargin(tenantId);
  }
}
