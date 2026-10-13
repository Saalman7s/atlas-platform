import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/ai-print-client';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * Global concurrency-1 lock for `AiRoute.CLAUDE_CODE_OWNER`.
 *
 * 🔴 Handed over from card ۳'s `MeteringService` header: that lock has to
 * be held for the FULL duration of the provider call, which only exists
 * from this card on — card ۳ deliberately did not build it.
 *
 * Why a FIXED lock key, not `hashtext(tenantId)` like the cited bazaar
 * precedent (`apps/bazaar/app/api/invoices/route.ts:215`): that precedent
 * serializes PER ORGANIZATION, because every organization has its own
 * invoice sequence. Route ۱ is the opposite — there is exactly ONE Claude
 * Code subscription for the whole gateway (CHAT_GATEWAY_PLAN.md §۰.۳: "مسیر
 * ۱ با فارم مدیرها یک سهمیه دارد"), shared across every tenant that is
 * ever granted it, so the lock must be GLOBAL, not per-tenant — two
 * different tenants both calling route ۱ at once must still serialize to
 * one at a time.
 *
 * Why `pg_try_advisory_xact_lock` (non-blocking, transaction-scoped) and
 * not the bazaar precedent's blocking `pg_advisory_xact_lock`:
 *   - non-blocking ⇒ "refused" (card's explicit option) instead of
 *     "queued" — a second caller gets an immediate 429 rather than its
 *     HTTP connection (and a reserved Postgres pool connection) hanging for
 *     however long the first `claude` process takes to finish.
 *   - transaction-scoped (not session-scoped `pg_advisory_lock`/`_unlock`)
 *     ⇒ the lock is released automatically on commit OR rollback, even if
 *     this process crashes mid-call. A session-scoped lock would need the
 *     unlock to run on the EXACT SAME pooled connection that acquired it,
 *     which Prisma's connection pool does not guarantee across two
 *     separate calls — and a crash between lock and unlock would leak it
 *     until that connection is closed, which pooled connections rarely are.
 *
 * Trade-off accepted deliberately: the transaction (and its one reserved
 * pool connection) stays open for the ENTIRE provider call, which can be
 * slow (a `claude` CLI run, not a simple query). Acceptable because
 * concurrency is capped at exactly 1 for this route by construction — at
 * most one connection is ever held this way at a time — and route ۱ is
 * Saeed's own low-volume channel (daily cap default 300), not a hot path.
 */
export type OwnerRouteLockResult<T> = { acquired: true; result: T } | { acquired: false };

@Injectable()
export class OwnerRouteLockService {
  constructor(private readonly prisma: PrismaService) {}

  async runExclusive<T>(task: () => Promise<T>): Promise<OwnerRouteLockResult<T>> {
    return this.prisma.$transaction(
      async (tx) => {
        const rows = await tx.$queryRaw<{ locked: boolean }[]>(
          Prisma.sql`SELECT pg_try_advisory_xact_lock(hashtext('ai_hub_owner_route_v1')) AS locked`,
        );
        if (!rows[0]?.locked) {
          return { acquired: false as const };
        }
        const result = await task();
        return { acquired: true as const, result };
      },
      {
        // The provider call this lock is held across can genuinely take
        // minutes (an agentic CLI run) — Prisma's interactive-transaction
        // default timeout (5s) would abort it mid-call otherwise.
        timeout: Number(process.env['AI_HUB_OWNER_ROUTE_LOCK_TIMEOUT_MS'] ?? 300_000),
        maxWait: 5_000,
      },
    );
  }
}
