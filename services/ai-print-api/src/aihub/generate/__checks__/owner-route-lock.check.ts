/**
 * Runnable proof for the route-۱ concurrency-۱ lock (card ۴'s 🔴 handover
 * from card ۳) — no test framework, per the pattern `metering.check.ts`
 * (card ۳) already established in this service.
 *
 * Run inside the ai-print-api container, against the real `aip_db`:
 *   docker compose -f docker-compose.dev.yml exec -T ai-print-api sh -lc \
 *     'cd services/ai-print-api && node -r ts-node/register -r tsconfig-paths/register \
 *      src/aihub/generate/__checks__/owner-route-lock.check.ts'
 *
 * Fires TWO concurrent `runExclusive()` calls, each holding the lock for
 * 800ms (long enough that the `fake` adapter's near-instant real
 * `generate()` could never produce this overlap on its own — this check
 * exists because the HTTP acceptance test cannot reliably manufacture the
 * race window). Asserts exactly ONE acquires the lock and the other is
 * refused immediately (not after waiting ~800ms for the first to finish —
 * that would mean it blocked/queued rather than refused), and that the
 * lock is free again afterward.
 */
import { PrismaService } from '../../../prisma/prisma.service';
import { OwnerRouteLockService } from '../owner-route-lock.service';

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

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

async function main(): Promise<void> {
  const prisma = new PrismaService();
  await prisma.$connect();
  const lock = new OwnerRouteLockService(prisma);

  // ── case (a) — two concurrent calls ⇒ exactly one acquires, the other
  //     is refused immediately, never blocking on the first ─────────────
  {
    const order: string[] = [];
    const callA = lock.runExclusive('saeed-test-station', async () => {
      order.push('a-start');
      await sleep(800);
      order.push('a-end');
      return 'a';
    });
    // Give callA a moment to actually acquire the lock before callB tries —
    // still well inside its 800ms hold.
    await sleep(100);
    const startB = Date.now();
    const callB = lock.runExclusive('saeed-test-station', async () => {
      order.push('b-ran'); // must NEVER happen while A holds the lock
      return 'b';
    });
    // Measure B's OWN resolution time, not the time until `Promise.all`
    // settles (that waits for A too, which would make B look just as slow
    // as A even though it was refused instantly — exactly the bug this
    // check exists to catch, so it must not hide the same bug in itself).
    let bElapsedMs = -1;
    const bTimed = callB.then((r) => {
      bElapsedMs = Date.now() - startB;
      return r;
    });

    const [resultA, resultB] = await Promise.all([callA, bTimed]);

    report(
      '(a) A acquires the lock',
      resultA.acquired === true && resultA.result === 'a',
      `resultA=${JSON.stringify(resultA)}`,
    );
    report(
      '(a) B is refused, not queued',
      resultB.acquired === false,
      `resultB=${JSON.stringify(resultB)}`,
    );
    report(
      '(a) B returns almost immediately — refused, not blocked for ~800ms behind A',
      bElapsedMs < 400,
      `bElapsedMs=${bElapsedMs}`,
    );
    report(
      "(a) B's task body never ran while A held the lock",
      !order.includes('b-ran'),
      `order=${JSON.stringify(order)}`,
    );
  }

  // ── case (b) — after A releases, a THIRD call can acquire the lock ────
  {
    const result = await lock.runExclusive('saeed-test-station', async () => 'c');
    report('(b) lock is free again after A released it', result.acquired === true && result.result === 'c');
  }

  // ── case (c) — card ۱۸: two DIFFERENT stations never block each other ──
  // Same shape as case (a) (one holds the lock for 800ms, the other starts
  // 100ms in) but with two distinct station keys — both must ACQUIRE and
  // both must actually run concurrently (neither waits for the other),
  // proving the station id is really part of the lock key and not just a
  // parameter that happens to be ignored.
  {
    const order: string[] = [];
    const callSaeed = lock.runExclusive('saeed', async () => {
      order.push('saeed-start');
      await sleep(500);
      order.push('saeed-end');
      return 'saeed';
    });
    await sleep(100);
    const startRedman = Date.now();
    const callRedman = lock.runExclusive('redman', async () => {
      order.push('redman-ran-concurrently');
      return 'redman';
    });
    let redmanElapsedMs = -1;
    const redmanTimed = callRedman.then((r) => {
      redmanElapsedMs = Date.now() - startRedman;
      return r;
    });

    const [resultSaeed, resultRedman] = await Promise.all([callSaeed, redmanTimed]);

    report(
      '(c) both stations acquire — neither refused the other',
      resultSaeed.acquired === true && resultRedman.acquired === true,
      `resultSaeed=${JSON.stringify(resultSaeed)} resultRedman=${JSON.stringify(resultRedman)}`,
    );
    report(
      "(c) redman's call ran WHILE saeed's was still holding its lock, not after",
      order.indexOf('redman-ran-concurrently') !== -1 && order.indexOf('redman-ran-concurrently') < order.indexOf('saeed-end'),
      `order=${JSON.stringify(order)}`,
    );
    report(
      "(c) redman's call returned almost immediately — never blocked behind saeed's",
      redmanElapsedMs < 400,
      `redmanElapsedMs=${redmanElapsedMs}`,
    );
  }

  await prisma.$disconnect();
  console.log(`\n${passCount} passed, ${failCount} failed`);
  if (failCount > 0) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error('owner-route-lock.check.ts crashed:', error);
  process.exitCode = 1;
});
