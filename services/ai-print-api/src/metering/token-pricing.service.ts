import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ExchangeRateService } from '../pricing/exchange-rate.service';

export interface TokenPriceInput {
  tenantId: string;
  provider: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  cachedTokens?: number;
}

export interface TokenPriceOutput {
  costUsd: number;
  usdToTomanRate: number;
  rateSource: string;
  marginPercent: number;
  /** Final customer price in RIAL (toman × 10) — see header note. */
  priceRial: bigint;
}

/**
 * Token-based pricing for ai-hub route 2 (Anthropic API) calls.
 *
 * 🔴 Deliberately NOT `PricingService.calculate()`, even though both end at a
 * Rial price for the same tenant. `calculate()`:
 *   - is per IMAGE (`outputCount`, `urgentMultiplier`), not per token;
 *   - adds a hard-coded `hqFee = 50_000` that only makes sense for the
 *     image-generation + HQ-print pipeline;
 *   - returns `currency: 'TOMAN'`, while `UsageRecord.priceRial` is RIAL.
 *
 * What IS reused from that path, on purpose, per the card: the same
 * `ExchangeRateService.getEffectiveRate(tenantId)` call, and the same
 * `Tenant.marginPercent` field with the same `AIPP_PRICING_MARGIN_PERCENT`
 * env fallback (read at call time here, not at module load, so it can be
 * overridden by a test/script without import-order games).
 *
 * The three differences, written down so nobody "unifies" this with
 * `PricingService.calculate()` later and silently divides every chat price
 * by ten:
 *   1. Unit — `ModelPrice.*UsdPerMTok` is USD per MILLION tokens, not per
 *      image. There is no `outputCount`/`urgentMultiplier` here; token
 *      counts already encode volume.
 *   2. No `hqFee` — that 50_000 flat fee is the image pipeline's HQ step;
 *      chat has nothing equivalent.
 *   3. Currency — this returns `priceRial` directly, already × 10 from
 *      Toman. `calculate()` returns Toman and leaves the × 10 to its caller.
 */
@Injectable()
export class TokenPricingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly exchangeRate: ExchangeRateService,
  ) {}

  async price(input: TokenPriceInput): Promise<TokenPriceOutput> {
    const now = new Date();
    const modelPrice = await this.prisma.modelPrice.findFirst({
      where: {
        provider: input.provider,
        model: input.model,
        isActive: true,
        effectiveFrom: { lte: now },
        OR: [{ effectiveTo: null }, { effectiveTo: { gt: now } }],
      },
      orderBy: { effectiveFrom: 'desc' },
    });
    if (!modelPrice) {
      throw new Error(
        `TokenPricingService: no active ModelPrice row for provider="${input.provider}" model="${input.model}". ` +
          `Prices are data, not code (see schema comment) — add a ModelPrice row, don't hard-code a rate here.`,
      );
    }

    const tenant = await this.prisma.tenant.findUnique({
      where: { id: input.tenantId },
      select: { marginPercent: true },
    });
    const marginPercent = tenant?.marginPercent ?? Number(process.env['AIPP_PRICING_MARGIN_PERCENT'] ?? 30);

    const { rateToman, source } = await this.exchangeRate.getEffectiveRate(input.tenantId);

    const cachedTokens = input.cachedTokens ?? 0;
    const cacheReadRate = modelPrice.cacheReadUsdPerMTok ?? modelPrice.inputUsdPerMTok;
    const costUsd =
      (input.inputTokens / 1_000_000) * modelPrice.inputUsdPerMTok +
      (input.outputTokens / 1_000_000) * modelPrice.outputUsdPerMTok +
      (cachedTokens / 1_000_000) * cacheReadRate;

    const priceToman = costUsd * rateToman * (1 + marginPercent / 100);
    const priceRial = BigInt(Math.round(priceToman * 10));

    return { costUsd, usdToTomanRate: rateToman, rateSource: source, marginPercent, priceRial };
  }
}
