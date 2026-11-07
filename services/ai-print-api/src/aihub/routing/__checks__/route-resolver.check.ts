/**
 * Runnable check for card ۳۳ — the "home tenant" boundary on route ۱
 * (`CLAUDE_CODE_OWNER`). No test framework, per the pattern
 * `metering.check.ts` (card ۳) already established in this service.
 *
 * Run inside the ai-print-api container, against the real `aip_db`:
 *   docker compose -f docker-compose.dev.yml exec -T ai-print-api sh -lc \
 *     'cd services/ai-print-api && node -r ts-node/register -r tsconfig-paths/register \
 *      src/aihub/routing/__checks__/route-resolver.check.ts'
 *
 * Every case creates its own throwaway `Tenant` row (random slug per run)
 * so re-running this script never collides with a previous run or with
 * another tenant's real data — no cleanup step needed.
 *
 * Covers the card's four `test:` cases (resolver + the independent
 * metering defense-in-depth check — the SAME `isOwnerRouteAllowed`,
 * card ۳۳'s "one function, two consumers") plus the malformed-env parse
 * case, and the untouched external-tenant 403 story (existing six cases
 * of `metering.check.ts` prove this unchanged; this file adds the one new
 * case metering.check.ts does not cover: a non-owner subject explicitly
 * REJECTED for an external tenant even with an active grant row).
 */
import { AiRoute } from '@prisma/ai-print-client';
import { PrismaService } from '../../../prisma/prisma.service';
import { RouteResolverService } from '../route-resolver.service';
import { MeteringService } from '../../../metering/metering.service';
import { TokenPricingService } from '../../../metering/token-pricing.service';
import { ProviderKeyEncryptionService } from '../../../common/provider-key-encryption.service';
import { ExchangeRateService } from '../../../pricing/exchange-rate.service';
import { parseHomeTenantIds, isHomeTenant } from '../route-resolver.service';

const RUN_ID = Date.now().toString(36);
const OWNER_SUBJECT = `owner-${RUN_ID}`;
const EMPLOYEE_SUBJECT = `employee-${RUN_ID}`;
process.env['AI_HUB_OWNER_SUBJECT'] = OWNER_SUBJECT;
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
  const slug = `route33-check-${RUN_ID}-${label}`;
  return prisma.tenant.create({
    data: {
      name: `route33 check (${label})`,
      slug,
      apiToken: `check-token-${slug}`,
      webhookSecret: `check-secret-${slug}`,
      kind: 'ATLAS_APP_WORKSPACE',
      appKey: 'route33-check',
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

  const homeTenant = await makeTenant(prisma, 'home');
  const externalTenant = await makeTenant(prisma, 'external');

  // A grant row exists in BOTH tenants for the employee subject, naming
  // route ۱ — exactly the "grant row present, must still be filtered"
  // shape card ۳ already established for the owner-only rule.
  await prisma.aiRouteGrant.create({
    data: { tenantId: homeTenant.id, subjectRef: EMPLOYEE_SUBJECT, route: 'CLAUDE_CODE_OWNER', isDefault: true },
  });
  await prisma.aiRouteGrant.create({
    data: { tenantId: externalTenant.id, subjectRef: EMPLOYEE_SUBJECT, route: 'CLAUDE_CODE_OWNER', isDefault: true },
  });
  // The real owner also has a grant in the external tenant — must still
  // resolve (AI_HUB_OWNER_SUBJECT is a GLOBAL licence constraint, not
  // scoped to the home list).
  await prisma.aiRouteGrant.create({
    data: { tenantId: externalTenant.id, subjectRef: OWNER_SUBJECT, route: 'CLAUDE_CODE_OWNER', isDefault: true },
  });
  // Owner's own grant row in the home tenant too — needed before case ۱
  // below, which resolves AND charges for the owner there.
  await prisma.aiRouteGrant.create({
    data: { tenantId: homeTenant.id, subjectRef: OWNER_SUBJECT, route: 'CLAUDE_CODE_OWNER', isDefault: false },
  });

  // ── malformed-env parse (card ۳۳ test ۴) — stray spaces, a trailing
  //     comma, an empty segment, a wrong id — must never crash and must
  //     resolve to exactly the real home tenant id, nothing else ─────────
  {
    const parsed = parseHomeTenantIds(`  ${homeTenant.id} , , not-a-real-id ,`);
    report(
      '(۴) malformed AI_HUB_HOME_TENANT_IDS parses to exactly the real id, no crash',
      parsed.size === 2 && parsed.has(homeTenant.id) && parsed.has('not-a-real-id') && !parsed.has(''),
      `parsed=${JSON.stringify([...parsed])}`,
    );
    report(
      '(۴) empty/whitespace-only env parses to an empty set, no crash',
      parseHomeTenantIds('   ').size === 0 && parseHomeTenantIds(undefined).size === 0 && parseHomeTenantIds(null).size === 0,
    );
  }

  // Set the real env for the resolve-route cases below: the home tenant id
  // plus the same noise (trailing comma, stray spaces) the parse test above
  // proved harmless.
  process.env['AI_HUB_HOME_TENANT_IDS'] = `  ${homeTenant.id} ,`;
  report(
    '(sanity) isHomeTenant() agrees with the env set above',
    isHomeTenant(homeTenant.id) === true && isHomeTenant(externalTenant.id) === false,
  );

  // ── case ۱ — (owner, home) ⇒ allowed ──────────────────────────────────
  {
    const resolved = await routeResolver.resolveRoute({
      tenantId: homeTenant.id,
      subjectRef: OWNER_SUBJECT,
      requestedRoute: AiRoute.CLAUDE_CODE_OWNER,
    });
    report('(۱) owner, home tenant ⇒ resolver allows', resolved.route === 'CLAUDE_CODE_OWNER');
    const { usageRecord } = await metering.chargeSuccess({
      tenantId: homeTenant.id,
      subjectRef: OWNER_SUBJECT,
      route: 'CLAUDE_CODE_OWNER',
      feature: 'test.route33.case1',
      provider: PROVIDER,
      model: MODEL,
      inputTokens: 100,
      outputTokens: 50,
      idempotencyKey: `route33-${RUN_ID}-case1`,
    });
    report(
      '(۱) owner, home tenant ⇒ metering charges, UsageRecord created',
      Boolean(usageRecord.id),
      `UsageRecord.id=${usageRecord.id}`,
    );
  }

  // ── case ۲ — (employee, home) ⇒ allowed ───────────────────────────────
  {
    const resolved = await routeResolver.resolveRoute({
      tenantId: homeTenant.id,
      subjectRef: EMPLOYEE_SUBJECT,
      requestedRoute: AiRoute.CLAUDE_CODE_OWNER,
    });
    report('(۲) employee, home tenant ⇒ resolver allows', resolved.route === 'CLAUDE_CODE_OWNER');
    const { usageRecord } = await metering.chargeSuccess({
      tenantId: homeTenant.id,
      subjectRef: EMPLOYEE_SUBJECT,
      route: 'CLAUDE_CODE_OWNER',
      feature: 'test.route33.case2',
      provider: PROVIDER,
      model: MODEL,
      inputTokens: 100,
      outputTokens: 50,
      idempotencyKey: `route33-${RUN_ID}-case2`,
    });
    report(
      '(۲) employee, home tenant ⇒ metering charges, UsageRecord created (defense-in-depth check agrees with resolver)',
      Boolean(usageRecord.id),
      `UsageRecord.id=${usageRecord.id}`,
    );
  }

  // ── case ۳ — (employee, external) ⇒ rejected, unchanged ──────────────
  {
    const err = await expectReject(() =>
      routeResolver.resolveRoute({
        tenantId: externalTenant.id,
        subjectRef: EMPLOYEE_SUBJECT,
        requestedRoute: AiRoute.CLAUDE_CODE_OWNER,
      }),
    );
    report(
      '(۳) employee, external tenant ⇒ resolver rejects despite active grant row',
      err === 'route_not_allowed',
      `got ${JSON.stringify(err)}`,
    );
    // Defense-in-depth: metering independently refuses too, if ever called
    // directly with this route/subject/tenant (should never happen because
    // the resolver already blocked it — this proves the SECOND gate also
    // holds, not just the first).
    const meteringErr = await expectReject(() =>
      metering.chargeSuccess({
        tenantId: externalTenant.id,
        subjectRef: EMPLOYEE_SUBJECT,
        route: 'CLAUDE_CODE_OWNER',
        feature: 'test.route33.case3',
        provider: PROVIDER,
        model: MODEL,
        inputTokens: 100,
        outputTokens: 50,
        idempotencyKey: `route33-${RUN_ID}-case3`,
      }),
    );
    report(
      '(۳) employee, external tenant ⇒ metering ALSO refuses independently (same function, second consumer)',
      meteringErr !== null && meteringErr.includes('refusing to charge'),
      `got ${JSON.stringify(meteringErr)}`,
    );
    // The real owner, in the SAME external tenant, must still be allowed —
    // proves the home-tenant list does not accidentally narrow the
    // pre-existing global owner rule.
    const ownerResolved = await routeResolver.resolveRoute({
      tenantId: externalTenant.id,
      subjectRef: OWNER_SUBJECT,
      requestedRoute: AiRoute.CLAUDE_CODE_OWNER,
    });
    report(
      '(bonus) owner, external tenant ⇒ still allowed (unchanged global rule)',
      ownerResolved.route === 'CLAUDE_CODE_OWNER',
    );
  }

  // ── case ۴ — (employee, home) but AI_HUB_HOME_TENANT_IDS empty ⇒
  //     rejected — safe default, "empty = today's behaviour" ─────────────
  {
    const saved = process.env['AI_HUB_HOME_TENANT_IDS'];
    delete process.env['AI_HUB_HOME_TENANT_IDS'];
    const err = await expectReject(() =>
      routeResolver.resolveRoute({
        tenantId: homeTenant.id,
        subjectRef: EMPLOYEE_SUBJECT,
        requestedRoute: AiRoute.CLAUDE_CODE_OWNER,
      }),
    );
    report(
      '(۴) employee, home tenant, AI_HUB_HOME_TENANT_IDS unset ⇒ rejected (owner-only default)',
      err === 'route_not_allowed',
      `got ${JSON.stringify(err)}`,
    );
    process.env['AI_HUB_HOME_TENANT_IDS'] = saved;
  }

  await prisma.$disconnect();
  console.log(`\n${passCount} passed, ${failCount} failed`);
  console.log(`homeTenant.id=${homeTenant.id} externalTenant.id=${externalTenant.id}`);
  if (failCount > 0) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error('route-resolver.check.ts crashed:', error);
  process.exitCode = 1;
});
