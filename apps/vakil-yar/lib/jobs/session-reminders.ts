// یادآوری پیامکی پیش از جلسه‌ی دادگاه (S1-F). با @atlas/scheduler ثبت و از app/api/cron
// صدا زده می‌شود. idempotency با فلگ CourtSession.reminderSent تضمین می‌شود — اجرای مکرر
// این job در بازه‌ی یادآوری همان جلسه دوباره پیامک نمی‌فرستد.
import type { ScheduledJob, ScheduledJobRunSummary } from '@atlas/scheduler'
import { toJalaliDateTime } from '@atlas/persian-date'
import { db } from '@/lib/db'
import { sendReminderSms } from '@/lib/sms-service'

const REMINDER_WINDOW_HOURS = 24

export const sessionReminderJob: ScheduledJob = {
  name: 'session-reminders',
  async run(): Promise<ScheduledJobRunSummary> {
    const now = new Date()
    const windowEnd = new Date(now.getTime() + REMINDER_WINDOW_HOURS * 60 * 60 * 1000)

    const dueSessions = await db.courtSession.findMany({
      where: { reminderSent: false, sessionAt: { gte: now, lte: windowEnd } },
      include: {
        case: {
          include: {
            ownerMembership: { include: { user: true } },
            assignedMembership: { include: { user: true } },
          },
        },
      },
    })

    let sent = 0
    let failed = 0
    let skipped = 0

    for (const session of dueSessions) {
      // اولویت با کارآموزِ ارجاعی است — اگر پرونده به کارآموزی تخصیص داده شده، یادآوری
      // برای او می‌رود، وگرنه برای وکیل صاحب پرونده.
      const recipientMembership = session.case.assignedMembership ?? session.case.ownerMembership
      const mobile = recipientMembership?.user.mobile
      if (!mobile) {
        skipped++
        continue
      }

      const when = toJalaliDateTime(session.sessionAt)
      const message = `یادآوری جلسه‌ی دادگاه — پرونده‌ی ${session.case.caseNumber}، ${when}${session.location ? `، ${session.location}` : ''}`
      const result = await sendReminderSms(session.tenantId, mobile, message)

      if (result.success) {
        await db.courtSession.update({ where: { id: session.id }, data: { reminderSent: true } })
        sent++
      } else {
        failed++
      }
    }

    return { processed: dueSessions.length, sent, failed, skipped }
  },
}
