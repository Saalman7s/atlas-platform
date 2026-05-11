/**
 * Monitoring & Background Sync Service
 * 
 * این سرویس در Next.js با استفاده از route handler اجرا می‌شود.
 * برای sync مداوم از یک cron-like mechanism استفاده می‌کند.
 * 
 * در production از یک cron job خارجی (مثل Vercel Cron یا system cron) استفاده کنید.
 */

import { syncSitesForAdmin } from '@/lib/site-sync';

// ─── Types ────────────────────────────────────────────────────────────────────

interface SyncState {
  isRunning: boolean;
  lastRunAt: Date | null;
  lastResult: {
    added: number;
    errors: string[];
    method: string;
  } | null;
  consecutiveErrors: number;
}

// ─── State ────────────────────────────────────────────────────────────────────

// Global state برای جلوگیری از اجرای موازی
const state: SyncState = {
  isRunning: false,
  lastRunAt: null,
  lastResult: null,
  consecutiveErrors: 0,
};

const SYNC_INTERVAL_MS = 5 * 60 * 1000;   // هر ۵ دقیقه
const MAX_CONSECUTIVE_ERRORS = 5;          // بعد از ۵ خطای متوالی، sync را متوقف کن
const ERROR_BACKOFF_MS = 30 * 60 * 1000;  // بعد از خطاهای زیاد، ۳۰ دقیقه صبر کن

let syncTimer: ReturnType<typeof setTimeout> | null = null;

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * شروع background sync
 * در app initialization فراخوانی می‌شود
 */
export function startBackgroundSync(): void {
  // از اجرای مجدد در hot-reload جلوگیری کن
  if (syncTimer) return;

  console.log('[monitoring] Background site sync started');
  scheduleNextSync(0); // اولین sync فوری
}

/**
 * توقف background sync
 */
export function stopBackgroundSync(): void {
  if (syncTimer) {
    clearTimeout(syncTimer);
    syncTimer = null;
    console.log('[monitoring] Background site sync stopped');
  }
}

/**
 * وضعیت فعلی sync
 */
export function getSyncStatus(): SyncState & { nextRunIn: number | null } {
  return {
    ...state,
    nextRunIn: syncTimer ? SYNC_INTERVAL_MS : null,
  };
}

/**
 * اجرای فوری sync (برای trigger دستی)
 */
export async function runSyncNow(): Promise<typeof state.lastResult> {
  await performSync();
  return state.lastResult;
}

// ─── Private Logic ────────────────────────────────────────────────────────────

function scheduleNextSync(delayMs: number): void {
  syncTimer = setTimeout(async () => {
    syncTimer = null;
    await performSync();

    // تعیین delay بعدی
    const nextDelay =
      state.consecutiveErrors >= MAX_CONSECUTIVE_ERRORS
        ? ERROR_BACKOFF_MS
        : SYNC_INTERVAL_MS;

    scheduleNextSync(nextDelay);
  }, delayMs);

  // از block شدن process جلوگیری کن
  if (syncTimer.unref) {
    syncTimer.unref();
  }
}

async function performSync(): Promise<void> {
  // از اجرای همزمان چندین sync جلوگیری کن
  if (state.isRunning) return;

  state.isRunning = true;

  try {
    const result = await syncSitesForAdmin();

    state.lastResult = {
      added: result.added,
      errors: result.errors,
      method: result.method,
    };
    state.consecutiveErrors = 0;
    state.lastRunAt = new Date();

    if (result.added > 0) {
      console.log(
        `[monitoring] Sync complete: +${result.added} sites (${result.method})`
      );
    }

    if (result.errors.length > 0) {
      console.warn('[monitoring] Sync errors:', result.errors);
    }
  } catch (err) {
    state.consecutiveErrors++;
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[monitoring] Sync failed (attempt ${state.consecutiveErrors}):`, msg);

    if (state.consecutiveErrors >= MAX_CONSECUTIVE_ERRORS) {
      console.error(
        `[monitoring] Too many errors (${MAX_CONSECUTIVE_ERRORS}). Backing off for ${ERROR_BACKOFF_MS / 60000} minutes.`
      );
    }
  } finally {
    state.isRunning = false;
  }
}
