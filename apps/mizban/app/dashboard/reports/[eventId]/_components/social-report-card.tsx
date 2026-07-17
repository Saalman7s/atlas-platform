import { forwardRef } from 'react'
import { toJalali } from '@atlas/persian-date'
import { SOCIAL_EXCLUDED_SECTIONS, reportSectionLabels, type ReportSectionId } from '@/lib/constants/report'

export type ReportData = {
  event: Record<string, unknown>
  sections: Record<string, Record<string, unknown>>
}

/** کارت اجتماعی — پس‌زمینه‌ی گرادیان با توکن‌های تم، اعداد درشت، بدون بخش issues (§۳.۲ سند). */
export const SocialReportCard = forwardRef<HTMLDivElement, { report: ReportData; sections: ReportSectionId[]; variant: 'story' | 'square' }>(
  function SocialReportCard({ report, sections, variant }, ref) {
    const visibleSections = sections.filter((s) => !SOCIAL_EXCLUDED_SECTIONS.has(s))
    const overview = report.sections.overview as { totalPersons: number; groupCount: number } | undefined
    const presence = report.sections.presence as { avgPresenceHours: number } | undefined
    const survey = report.sections.survey as { avgOverallScore: number; participationRate: number } | undefined

    return (
      <div
        ref={ref}
        className={
          variant === 'story'
            ? 'w-[540px] h-[960px] p-10 flex flex-col justify-between'
            : 'w-[720px] h-[720px] p-10 flex flex-col justify-between'
        }
        style={{ background: 'linear-gradient(160deg, var(--color-primary), var(--color-primary-active, var(--color-primary)))' }}
      >
        <div className="text-primary-foreground space-y-1">
          <p className="text-sm opacity-80">گزارش دوره</p>
          <h1 className="text-3xl font-bold">{String(report.event.name)}</h1>
          <p className="text-sm opacity-80">
            {toJalali(String(report.event.startDate))} تا {toJalali(String(report.event.endDate))}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {visibleSections.includes('overview') && overview && (
            <>
              <div className="rounded-xl bg-white/15 p-4 text-primary-foreground">
                <p className="text-3xl font-bold">{overview.totalPersons}</p>
                <p className="text-xs opacity-80">میهمان</p>
              </div>
              <div className="rounded-xl bg-white/15 p-4 text-primary-foreground">
                <p className="text-3xl font-bold">{overview.groupCount}</p>
                <p className="text-xs opacity-80">گروه</p>
              </div>
            </>
          )}
          {visibleSections.includes('presence') && presence && (
            <div className="rounded-xl bg-white/15 p-4 text-primary-foreground">
              <p className="text-3xl font-bold">{presence.avgPresenceHours}</p>
              <p className="text-xs opacity-80">میانگین ساعت حضور</p>
            </div>
          )}
          {visibleSections.includes('survey') && survey && (
            <div className="rounded-xl bg-white/15 p-4 text-primary-foreground">
              <p className="text-3xl font-bold">{survey.avgOverallScore || '—'}</p>
              <p className="text-xs opacity-80">رضایت میهمانان (از ۵)</p>
            </div>
          )}
        </div>

        <p className="text-center text-xs text-primary-foreground opacity-70">
          {visibleSections.map((s) => reportSectionLabels[s]).join(' · ')}
        </p>
      </div>
    )
  }
)
