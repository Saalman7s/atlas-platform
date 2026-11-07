// پیش‌نمای کوچک بالای چهار کاشی مخاطب بخش دوم — جای تصویر محصول در کاشی‌های بزرگ ClickUp
// (Projects/Docs/Brain/Chat). عمداً تصویر نیست: چند خط HTML با توکن‌های --lk-* تا با برند
// عوض شود و چیزی هم وانمود نکند که اسکرین‌شات واقعی است. تزئینی‌اند (aria-hidden در audience.tsx).
import type { AudienceKey } from './audience-modules'

const card = 'rounded-lg border border-[var(--lk-line)] bg-[var(--lk-paper)] shadow-sm'
const bar = 'h-1.5 rounded-full bg-[var(--lk-ink)]/10'
const pill = 'rounded-md px-2 py-0.5 text-[10px] font-medium'

// چک‌لیست روزانه‌ی کارآموز با درصد پیشرفت
function Trainee() {
  return (
    <div className={`${card} w-[78%] space-y-2 p-3`}>
      {[true, true, false].map((done, i) => (
        <div key={i} className="flex items-center gap-2">
          <span
            className={`flex size-3.5 shrink-0 items-center justify-center rounded-[4px] border ${
              done ? 'border-[var(--lk-ink)] bg-[var(--lk-ink)]' : 'border-[var(--lk-ink)]/30'
            }`}
          >
            {done && <span className="size-1.5 rounded-full bg-[var(--lk-gold)]" />}
          </span>
          <span className={`${bar} ${done ? 'w-3/5' : 'w-4/5'}`} />
        </div>
      ))}
      <div className="flex items-center gap-2 pt-0.5">
        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--lk-ink)]/10">
          <span className="block h-full w-2/3 rounded-full bg-[var(--lk-teal)]" />
        </span>
        <span className="text-[10px] font-bold text-[var(--lk-ink)]">۶۶٪</span>
      </div>
    </div>
  )
}

// دو ستون وضعیت پرونده — شبیه کانبان Projects در ClickUp
function Independent() {
  return (
    <div className="flex w-[88%] gap-2">
      {[
        { label: 'در جریان', tone: 'bg-[var(--lk-teal)] text-[var(--lk-paper)]', n: '۵' },
        { label: 'مختومه', tone: 'bg-[var(--lk-ink)] text-[var(--lk-paper)]', n: '۳' },
      ].map((col) => (
        <div key={col.label} className="flex-1 space-y-1.5">
          <div className="flex items-center gap-1.5">
            <span className={`${pill} ${col.tone}`}>{col.label}</span>
            <span className="text-[10px] text-[var(--lk-ink-muted)]">{col.n}</span>
          </div>
          <div className={`${card} space-y-2 p-2.5`}>
            <span className={`${bar} block w-4/5`} />
            <div className="flex -space-x-1.5 space-x-reverse">
              <span className="size-4 rounded-full border border-[var(--lk-paper)] bg-[var(--lk-gold)]" />
              <span className="size-4 rounded-full border border-[var(--lk-paper)] bg-[var(--lk-teal)]/70" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

// تیم سرپرست: کارآموزها و پرونده‌های ارجاعی
function Supervisor() {
  return (
    <div className={`${card} w-[78%] space-y-2 p-3`}>
      {[
        { c: 'bg-[var(--lk-gold)]', w: 'w-3/5', tag: 'ارجاع' },
        { c: 'bg-[var(--lk-teal)]', w: 'w-2/5', tag: 'جلسه' },
        { c: 'bg-[var(--lk-ink)]/60', w: 'w-1/2', tag: 'ارجاع' },
      ].map((r, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className={`size-4 shrink-0 rounded-full ${r.c}`} />
          <span className={`${bar} ${r.w}`} />
          <span className={`${pill} ms-auto bg-[var(--lk-ink)]/[0.06] text-[var(--lk-ink-muted)]`}>{r.tag}</span>
        </div>
      ))}
    </div>
  )
}

// قرارداد سازمان با امضا و مهر — شبیه برگه‌ی Docs در ClickUp
function Org() {
  return (
    <div className="relative w-[70%]">
      <div className={`${card} absolute inset-0 translate-x-2 -rotate-3 opacity-60`} />
      <div className={`${card} relative space-y-1.5 p-3`}>
        <span className="block h-2 w-1/2 rounded-full bg-[var(--lk-ink)]/70" />
        <span className={`${bar} block w-full`} />
        <span className={`${bar} block w-11/12`} />
        <span className={`${bar} block w-3/4`} />
        <div className="flex items-end justify-between pt-1">
          <svg viewBox="0 0 60 16" className="h-4 w-14 text-[var(--lk-ink)]" fill="none" aria-hidden>
            <path d="M2 12c6-10 9 2 14-4s6 6 11 0 8-6 12 2 9-4 19-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <span className="size-6 rounded-full border-2 border-[var(--lk-gold)]/80" />
        </div>
      </div>
    </div>
  )
}

export const AUDIENCE_PREVIEW: Record<AudienceKey, () => React.JSX.Element> = {
  TRAINEE: Trainee,
  INDEPENDENT: Independent,
  SUPERVISOR: Supervisor,
  ORG: Org,
}
