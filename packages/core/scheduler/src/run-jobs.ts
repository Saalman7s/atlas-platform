import type { ScheduledJob, ScheduledJobResult } from './types'

/**
 * هر job را مستقل اجرا می‌کند — خطای یک job بقیه را متوقف نمی‌کند (الگوی وظایف
 * مستقل با try/catch جداگانه در scheduler_service شباک). نتیجه‌ی ساختاریافته برای
 * لاگ/پاسخ HTTP برمی‌گرداند؛ idempotency (جلوگیری از اجرای دوباره) مسئولیت خودِ job
 * است — مثلاً با یک فلگ dedupe در دیتابیس (نمونه: CourtSession.reminderSent).
 */
export async function runScheduledJobs(jobs: ScheduledJob[]): Promise<ScheduledJobResult[]> {
  const results: ScheduledJobResult[] = []

  for (const job of jobs) {
    const startedAt = Date.now()
    try {
      const summary = (await job.run()) ?? undefined
      const durationMs = Date.now() - startedAt
      results.push({ name: job.name, success: true, durationMs, summary })
      console.log(`[scheduler] job=${job.name} success duration_ms=${durationMs}`, summary ?? {})
    } catch (error) {
      const durationMs = Date.now() - startedAt
      const message = error instanceof Error ? error.message : String(error)
      results.push({ name: job.name, success: false, durationMs, error: message })
      console.error(`[scheduler] job=${job.name} failed duration_ms=${durationMs} error=${message}`)
    }
  }

  return results
}
