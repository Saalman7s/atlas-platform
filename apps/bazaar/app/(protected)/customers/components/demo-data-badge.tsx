// نشان «داده‌ی نمایشی» — صداقت با بیننده: هر صفحهٔ این پوسته آن را در سرصفحه دارد.
// با `DEMO_MODE = false` در demo-data.ts، همه‌جا با هم خاموش می‌شود.
//
// Source: apps/bazaar/.. الگوی ComingSoonBadge در
// packages/core/ui/components/common/coming-soon.tsx (نشان کوچک کنار عنوان صفحه).
// این‌جا لوکال ماند و به @atlas/ui نرفت چون معنایش مخصوص همین پوستهٔ دمو است
// (قاعدهٔ ۰ AGENT_TEMPLATE: فقط چیز بی‌منطقِ‌تجاری به core می‌رود).
import { Badge, BadgeDot } from '@atlas/ui'
import { DEMO_MODE } from '../demo-data'

export function DemoDataBadge({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  if (!DEMO_MODE) return null

  return (
    <Badge
      variant="warning"
      appearance="light"
      size={size}
      title="داده‌های این صفحه ساختگی‌اند — پروندهٔ مشتری واقعی منتظر فاز ۸ است"
    >
      <BadgeDot />
      داده‌ی نمایشی
    </Badge>
  )
}
