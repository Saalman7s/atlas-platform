import { NextResponse } from 'next/server'
import { runScheduledJobs, verifyCronSecret } from '@atlas/scheduler'
import { sessionReminderJob } from '@/lib/jobs/session-reminders'

/**
 * POST /api/cron — یک کرون سطح سرور (خارج از این مخزن) این را با هدر x-cron-secret
 * صدا می‌زند (رجوع به packages/core/scheduler/README.md). فعلاً فقط یک job — یادآوری
 * جلسه‌ی دادگاه؛ job های آینده در همین آرایه اضافه می‌شوند.
 */
export async function POST(request: Request) {
  if (!verifyCronSecret(request, process.env.CRON_SECRET)) {
    return NextResponse.json({ success: false, error: 'unauthorized' }, { status: 401 })
  }

  const results = await runScheduledJobs([sessionReminderJob])
  return NextResponse.json({ success: true, results })
}
