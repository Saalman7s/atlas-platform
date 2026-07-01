import { Injectable } from '@nestjs/common';
import { Priority } from '@prisma/ai-print-client';
import { PrismaService } from '../prisma/prisma.service';

export type PriceCalculationInput = {
  tenantId?: string;
  services: string[];
  priority?: Priority;
  modelTier?: 'standard' | 'premium';
  outputCount?: number;
  includeHq?: boolean;
};

export type PriceCalculationOutput = {
  basePrice: number;
  urgentMultiplier: number;
  modelTierFee: number;
  outputCount: number;
  hqFee: number;
  totalPrice: number;
  currency: 'TOMAN';
  details: {
    servicePrices: Record<string, number>;
    modelTier: string;
    ruleCount: number;
  };
};

@Injectable()
export class PricingService {
  constructor(private readonly prisma: PrismaService) {}

  async calculate(input: PriceCalculationInput): Promise<PriceCalculationOutput> {
    const outputCount = Math.max(1, input.outputCount ?? 1);
    const includeHq = input.includeHq ?? true;

    const defaults: Record<string, number> = {
      portrait_retouch: 120_000,
      background_remove: 90_000,
      artistic_style: 150_000,
      photo_restore: 180_000,
      clothing_change: 160_000,
      poster_create: 220_000,
    };

    const rules = input.tenantId
      ? await this.prisma.pricingRule.findMany({
          where: { tenantId: input.tenantId, isActive: true },
        })
      : [];

    const servicePrices: Record<string, number> = {};
    for (const service of input.services) {
      const rule = rules.find((r) => r.serviceType === service);
      servicePrices[service] = rule?.basePrice ?? defaults[service] ?? 100_000;
    }

    const basePrice = Object.values(servicePrices).reduce((a, b) => a + b, 0);
    const urgentMultiplier = input.priority === Priority.URGENT ? 1.5 : 1;
    const hqFee = includeHq ? 50_000 : 0;
    // مدل premium: ۸۰,۰۰۰ تومان به ازای هر سرویس
    const modelTierFee = input.modelTier === 'premium' ? input.services.length * 80_000 : 0;
    const totalPrice = Math.round(basePrice * urgentMultiplier * outputCount + hqFee + modelTierFee);

    return {
      basePrice,
      urgentMultiplier,
      modelTierFee,
      outputCount,
      hqFee,
      totalPrice,
      currency: 'TOMAN',
      details: {
        servicePrices,
        modelTier: input.modelTier ?? 'standard',
        ruleCount: rules.length,
      },
    };
  }
}
