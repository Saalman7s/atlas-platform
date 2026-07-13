import { Injectable } from '@nestjs/common';
import { Priority } from '@prisma/ai-print-client';
import { PrismaService } from '../prisma/prisma.service';
import { ExchangeRateService } from './exchange-rate.service';

/**
 * Placeholder fallbacks only — used when a tenant hasn't set
 * costUsdStandard/costUsdPremium for a provider via the WP plugin settings
 * page (TenantProviderConfig). These approximate published per-image costs
 * at the time this was written and WILL drift; operators should always set
 * the real values for the model they actually use.
 */
const DEFAULT_PROVIDER_COST_USD: Record<string, { standard: number; premium: number }> = {
  openai: { standard: 0.04, premium: 0.19 },
  gemini: { standard: 0.02, premium: 0.08 },
  gapgpt: { standard: 0.03, premium: 0.12 },
};

const DEFAULT_MARGIN_PERCENT = Number(process.env['AIPP_PRICING_MARGIN_PERCENT'] ?? 30);

export type PriceCalculationInput = {
  tenantId?: string;
  services: string[];
  priority?: Priority;
  modelTier?: 'standard' | 'premium';
  provider?: string;
  outputCount?: number;
  includeHq?: boolean;
};

export type PriceCalculationOutput = {
  costUsdPerImage: number;
  usdToTomanRate: number;
  rateSource: string;
  marginPercent: number;
  urgentMultiplier: number;
  outputCount: number;
  hqFee: number;
  totalPrice: number;
  currency: 'TOMAN';
  details: {
    provider: string;
    modelTier: string;
    services: string[];
  };
};

@Injectable()
export class PricingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly exchangeRate: ExchangeRateService,
  ) {}

  async calculate(input: PriceCalculationInput): Promise<PriceCalculationOutput> {
    const outputCount = Math.max(1, input.outputCount ?? 1);
    const includeHq = input.includeHq ?? true;
    const modelTier = input.modelTier ?? 'standard';

    const tenant = input.tenantId
      ? await this.prisma.tenant.findUnique({
          where: { id: input.tenantId },
          select: { defaultProvider: true, marginPercent: true },
        })
      : null;
    const provider = (input.provider ?? tenant?.defaultProvider ?? 'gapgpt').toLowerCase();

    const providerConfig = input.tenantId
      ? await this.prisma.tenantProviderConfig.findUnique({
          where: { tenantId_provider: { tenantId: input.tenantId, provider } },
          select: { costUsdStandard: true, costUsdPremium: true },
        })
      : null;

    // چون هر سفارش (صرف‌نظر از تعداد سرویس‌های انتخابی) دقیقاً یک تصویر از
    // پرووایدر تولید می‌کند، هزینه‌ی واقعی «به ازای تصویر» است نه «به ازای
    // سرویس» — منبع درست هزینه، تعرفه‌ی دلاری خود مدل است، نه یک جدول
    // تومانی ثابت.
    const fallback = DEFAULT_PROVIDER_COST_USD[provider] ?? DEFAULT_PROVIDER_COST_USD['gapgpt'];
    const costUsdPerImage =
      modelTier === 'premium'
        ? (providerConfig?.costUsdPremium ?? fallback.premium)
        : (providerConfig?.costUsdStandard ?? fallback.standard);

    const { rateToman, source } = await this.exchangeRate.getEffectiveRate(input.tenantId);

    const urgentMultiplier = input.priority === Priority.URGENT ? 1.5 : 1;
    const hqFee = includeHq ? 50_000 : 0;
    const marginPercent = tenant?.marginPercent ?? DEFAULT_MARGIN_PERCENT;

    const perImageToman = costUsdPerImage * rateToman * (1 + marginPercent / 100);
    const totalPrice = Math.round(perImageToman * urgentMultiplier * outputCount + hqFee);

    return {
      costUsdPerImage,
      usdToTomanRate: rateToman,
      rateSource: source,
      marginPercent,
      urgentMultiplier,
      outputCount,
      hqFee,
      totalPrice,
      currency: 'TOMAN',
      details: {
        provider,
        modelTier,
        services: input.services,
      },
    };
  }
}
