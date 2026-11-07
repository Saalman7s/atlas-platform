// بایگانی — ماکت «پرونده‌ها» که تا ۱۴۰۵/۰۷/۲۲ سمت چپ هیرو بود. سعید خواست بماند تا بعداً
// با داده‌ی واقعی پویا شود (docs/vakil-yar/features/landing-redesign.md). هسته هنوز کتابخانه‌ی
// طرح لندینگ ندارد، پس فعلاً همین‌جا کنار صفحه می‌ماند؛ پوشه‌ی `_archive` در هیچ page.tsx ی
// import نمی‌شود. به توکن‌های `--lk-*` ی layout.tsx وابسته است.
//
// ستون‌ها و برچسب‌ها با فیلدهای واقعی پرونده (S1-H) مطابق‌اند؛ برای پویا کردن، MOCK_CASES را
// با پرونده‌های واقعی (یا نمونه از lib/sample-data با نشان «نمونه») عوض کن.

const MOCK_CASES = [
  { number: '۱۴۰۴۰۲۱۱۸', client: 'شرکت آریا صنعت', status: 'در جریان', statusColor: 'var(--lk-gold)' },
  { number: '۱۴۰۴۰۱۰۹۲', client: 'خانم رحیمی', status: 'مختومه', statusColor: 'var(--lk-teal)' },
  { number: '۱۴۰۳۱۲۰۴۵', client: 'آقای نوروزی', status: 'در جریان', statusColor: 'var(--lk-gold)' },
]

export function CaseListMockup() {
  return (
    <div className="animate-in fade-in slide-in-from-bottom-8 delay-150 duration-700">
      <div className="rounded-2xl border border-[var(--lk-cream)]/10 bg-[var(--lk-navy-elevated)] p-2 shadow-2xl shadow-black/40">
        {/* نوار عنوان شبه‌مرورگر */}
        <div className="flex items-center gap-1.5 px-3 py-2.5">
          <span className="size-2.5 rounded-full bg-[var(--lk-cream)]/20" />
          <span className="size-2.5 rounded-full bg-[var(--lk-cream)]/20" />
          <span className="size-2.5 rounded-full bg-[var(--lk-cream)]/20" />
        </div>
        <div className="rounded-xl bg-[var(--lk-navy)] p-4">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-sm font-bold text-[var(--lk-cream)]">پرونده‌ها</span>
            <span className="rounded-full bg-[var(--lk-gold)]/15 px-2.5 py-1 text-[11px] text-[var(--lk-gold)]">
              ۷ پرونده‌ی فعال
            </span>
          </div>
          <div className="space-y-2">
            {MOCK_CASES.map((c) => (
              <div
                key={c.number}
                className="flex items-center justify-between rounded-lg bg-[var(--lk-cream)]/[0.04] px-3 py-2.5"
              >
                <div className="text-right">
                  <div className="text-xs font-medium text-[var(--lk-cream)]/90">{c.client}</div>
                  <div className="text-[11px] text-[var(--lk-cream)]/50">شماره {c.number}</div>
                </div>
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                  style={{ color: c.statusColor, backgroundColor: 'color-mix(in srgb, ' + c.statusColor + ' 15%, transparent)' }}
                >
                  {c.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-[var(--lk-cream)]/40">نمایی از پیشخوان مدیریت پرونده</p>
    </div>
  )
}
