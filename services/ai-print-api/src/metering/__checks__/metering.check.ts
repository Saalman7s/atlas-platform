/**
 * Runnable check for the metering engine + route resolver (card ۳, no test
 * framework — per the card, `ts-node` + `tsconfig-paths` directly).
 *
 * Run inside the ai-print-api container, against the real `aip_db`:
 *   docker compose -f docker-compose.dev.yml exec -T ai-print-api sh -lc \
 *     'cd services/ai-print-api && node -r ts-node/register -r tsconfig-paths/register src/metering/__checks__/metering.check.ts'
 *
 * Every case creates its own throwaway `Tenant` row (random slug per run) so
 * re-running this script never collides with a previous run or with another
 * tenant's real data — no cleanup step needed, nothing here touches a row
 * it didn't create itself this run.
 */
import { PrismaService } from '../../prisma/prisma.service';
import { ProviderKeyEncryptionService } from '../../common/provider-key-encryption.service';
import { ExchangeRateService } from '../../pricing/exchange-rate.service';
import { TokenPricingService } from '../token-pricing.service';
import { MeteringService } from '../metering.service';
import { RouteResolverService } from '../../aihub/routing/route-resolver.service';

const RUN_ID = Date.now().toString(36);
const OWNER_SUBJECT = `owner-${RUN_ID}`;
process.env['AI_HUB_OWNER_SUBJECT'] = OWNER_SUBJECT;
// Deterministic exchange rate for this run only (read at call time by
// ExchangeRateService — safe regardless of import order).
process.env['AIPP_FALLBACK_USD_TOMAN_RATE'] = '50000';

let passCount = 0;
let failCount = 0;

function report(label: string, ok: boolean, detail?: string): void {
  if (ok) {
    passCount++;
    console.log(`PASS — ${label}`);
  } else {
    failCount++;
    console.log(`FAIL — ${label}${detail ? `: ${detail}` : ''}`);
  }
}

async function expectReject(fn: () => Promise<unknown>): Promise<string | null> {
  try {
    await fn();
    return null;
  } catch (error) {
    if (error instanceof Error) {
      const response = (error as Error & { response?: unknown }).response;
      if (response && typeof response === 'object' && 'error' in response) {
        return String((response as { error: unknown }).error);
      }
      return error.message;
    }
    return String(error);
  }
}

async function makeTenant(prisma: PrismaService, label: string) {
  const slug = `metering-check-${RUN_ID}-${label}`;
  return prisma.tenant.create({
    data: {
      name: `metering check (${label})`,
      slug,
      apiToken: `check-token-${slug}`,
      webhookSecret: `check-secret-${slug}`,
      kind: 'ATLAS_APP_WORKSPACE',
      appKey: 'metering-check',
      externalWorkspaceId: slug,
    },
  });
}

async function main(): Promise<void> {
  const prisma = new PrismaService();
  await prisma.$connect();

  const encryption = new ProviderKeyEncryptionService();
  const exchangeRate = new ExchangeRateService(prisma, encryption);
  const tokenPricing = new TokenPricingService(prisma, exchangeRate);
  const metering = new MeteringService(prisma, tokenPricing);
  const routeResolver = new RouteResolverService(prisma);

  const PROVIDER = 'anthropic';
  const MODEL = `claude-check-model-${RUN_ID}`;
  await prisma.modelPrice.create({
    data: {
      provider: PROVIDER,
      model: MODEL,
      inputUsdPerMTok: 3,
      outputUsdPerMTok: 15,
      effectiveFrom: new Date(0),
      isActive: true,
    },
  });

  // ── case (a) — a user with no grant ⇒ route_not_allowed ──────────────────
  {
    const tenant = await makeTenant(prisma, 'a-no-grant');
    const subject = `user-no-grant-${RUN_ID}`;
    const err = await expectReject(() =>
      routeResolver.resolveRoute({ tenantId: tenant.id, subjectRef: subject }),
    );
    report('(a) no grant ⇒ route_not_allowed', err === 'route_not_allowed', `got ${JSON.stringify(err)}`);
  }

  // ── case (b) — CLAUDE_CODE_OWNER requested by a non-owner subjectRef,
  //     rejected even with a grant row present ──────────────────────────────
  {
    const tenant = await makeTenant(prisma, 'b-fake-owner');
    const fakeOwner = `user-fake-owner-${RUN_ID}`;
    await prisma.aiRouteGrant.create({
      data: { tenantId: tenant.id, subjectRef: fakeOwner, route: 'CLAUDE_CODE_OWNER', isDefault: true },
    });
    const err = await expectReject(() =>
      routeResolver.resolveRoute({
        tenantId: tenant.id,
        subjectRef: fakeOwner,
        requestedRoute: 'CLAUDE_CODE_OWNER',
      }),
    );
    report(
      '(b) CLAUDE_CODE_OWNER by non-owner ⇒ rejected despite grant row',
      err === 'route_not_allowed',
      `got ${JSON.stringify(err)}`,
    );

    // Bonus (not one of the six required cases, extra coverage): the real
    // owner, with an equivalent grant row, must be allowed.
    await prisma.aiRouteGrant.create({
      data: { tenantId: tenant.id, subjectRef: OWNER_SUBJECT, route: 'CLAUDE_CODE_OWNER', isDefault: true },
    });
    const resolved = await routeResolver.resolveRoute({
      tenantId: tenant.id,
      subjectRef: OWNER_SUBJECT,
      requestedRoute: 'CLAUDE_CODE_OWNER',
    });
    report(
      '(bonus) CLAUDE_CODE_OWNER by the real owner ⇒ allowed',
      resolved.route === 'CLAUDE_CODE_OWNER',
    );
  }

  // ── case (c) — the same idempotency key twice ⇒ exactly one UsageRecord ──
  {
    const tenant = await makeTenant(prisma, 'c-idempotency');
    const idempotencyKey = `idem-${RUN_ID}`;
    const chargeInput = {
      tenantId: tenant.id,
      subjectRef: `user-${RUN_ID}`,
      route: 'ANTHROPIC_API' as const,
      feature: 'test.idempotency',
      provider: PROVIDER,
      model: MODEL,
      inputTokens: 1000,
      outputTokens: 500,
      idempotencyKey,
    };
    const first = await metering.chargeSuccess(chargeInput);
    const second = await metering.chargeSuccess(chargeInput);
    const count = await prisma.usageRecord.count({ where: { tenantId: tenant.id, idempotencyKey } });
    report(
      '(c) duplicate idempotency key ⇒ exactly one UsageRecord',
      count === 1 && !first.deduped && second.deduped && second.usageRecord.id === first.usageRecord.id,
      `count=${count} firstDeduped=${first.deduped} secondDeduped=${second.deduped}`,
    );
  }

  // ── case (d) — 10 concurrent charges of a known amount ⇒ usedRial equals
  //     the exact sum and callCount equals 10 ────────────────────────────────
  let concurrencyTenantId = '';
  {
    const tenant = await makeTenant(prisma, 'd-concurrency');
    concurrencyTenantId = tenant.id;
    const subject = `user-${RUN_ID}`;
    const charges = Array.from({ length: 10 }, (_, i) =>
      metering.chargeSuccess({
        tenantId: tenant.id,
        subjectRef: subject,
        route: 'ANTHROPIC_API',
        feature: 'test.concurrency',
        provider: PROVIDER,
        model: MODEL,
        inputTokens: 1_000_000,
        outputTokens: 0,
        idempotencyKey: `concurrent-${RUN_ID}-${i}`,
      }),
    );
    const results = await Promise.all(charges);

    // Deterministic expected amount: 1,000,000 input tok * $3/MTok = $3.00
    // costUsd; rate=50000 (env override above); margin=30 (default, no
    // tenant override) ⇒ 3 * 50000 * 1.3 = 195000 Toman ⇒ ×10 = 1,950,000 Rial
    // per call ⇒ ×10 calls = 19,500,000 Rial.
    const expectedPerCall = 1_950_000n;
    const expectedTotal = expectedPerCall * 10n;

    const counter = await prisma.aiQuotaCounter.findUnique({
      where: { tenantId_period_periodStart: { tenantId: tenant.id, period: 'MONTHLY', periodStart: results[0].quota!.periodStart } },
    });

    const allPricedCorrectly = results.every((r) => r.usageRecord.priceRial === expectedPerCall);
    const ok =
      allPricedCorrectly &&
      counter !== null &&
      counter.usedRial === expectedTotal &&
      counter.callCount === 10;
    report(
      '(d) 10 concurrent charges ⇒ usedRial = exact sum, callCount = 10',
      ok,
      `usedRial=${counter?.usedRial} callCount=${counter?.callCount} expectedTotal=${expectedTotal} allPricedCorrectly=${allPricedCorrectly}`,
    );
    console.log(
      `    psql cross-check target → tenantId=${tenant.id} period=MONTHLY periodStart=${results[0].quota!.periodStart.toISOString()}`,
    );
  }

  // ── case (e) — a failed call ⇒ a UsageRecord with status ≠ OK still exists ─
  {
    const tenant = await makeTenant(prisma, 'e-failure');
    const { usageRecord } = await metering.recordFailure({
      tenantId: tenant.id,
      subjectRef: `user-${RUN_ID}`,
      route: 'ANTHROPIC_API',
      feature: 'test.failure',
      provider: PROVIDER,
      model: MODEL,
      status: 'PROVIDER_ERROR',
      errorCode: 'UPSTREAM_TIMEOUT',
      idempotencyKey: `fail-${RUN_ID}`,
    });
    const counterRowCount = await prisma.aiQuotaCounter.count({ where: { tenantId: tenant.id } });
    report(
      '(e) failed call ⇒ UsageRecord(status≠OK) exists, no counter touched',
      usageRecord.status !== 'OK' && counterRowCount === 0,
      `status=${usageRecord.status} counterRowCount=${counterRowCount}`,
    );
  }

  // ── case (f) — estimateOnly writes nothing and advances no counter ───────
  {
    const tenant = await makeTenant(prisma, 'f-estimate');
    const before = await prisma.usageRecord.count({ where: { tenantId: tenant.id } });
    const estimate = await metering.estimate({
      tenantId: tenant.id,
      route: 'ANTHROPIC_API',
      provider: PROVIDER,
      model: MODEL,
      inputTokens: 500_000,
      outputTokens: 0,
    });
    const after = await prisma.usageRecord.count({ where: { tenantId: tenant.id } });
    const counterRowCount = await prisma.aiQuotaCounter.count({ where: { tenantId: tenant.id } });
    report(
      '(f) estimateOnly ⇒ no new UsageRecord, no counter row',
      before === 0 && after === 0 && counterRowCount === 0 && estimate.priceRial > 0n,
      `before=${before} after=${after} counterRowCount=${counterRowCount} priceRial=${estimate.priceRial}`,
    );
  }

  console.log(`\n${passCount} PASS, ${failCount} FAIL`);
  console.log(`Concurrency-test tenantId for psql cross-check: ${concurrencyTenantId}`);

  await prisma.$disconnect();
  process.exit(failCount === 0 ? 0 : 1);
}

main().catch(async (error) => {
  console.error('FAIL — uncaught error:', error);
  process.exit(1);
});

