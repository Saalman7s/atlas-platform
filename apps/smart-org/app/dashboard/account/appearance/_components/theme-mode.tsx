// انتخاب حالت نمایش (روشن / تیره / سیستم) — **واقعی**: روی `next-themes`
// نشسته و همان‌جایی ذخیره می‌شود که منوی کاربر هدر می‌نویسد.
//
// Source: `~/projects/shaback/frontend/app/(protected)/account/home/
// settings-sidebar/components/advanced-settings-appearance.tsx` (سه کارت
// `Label` + `Input type=radio` ی پنهان + تیک `has-checked:`).
// upstream: vendor/metronic/metronic-tailwind-html-demos/dist/html/demo1/account/appearance.html
//
// drift ها:
//  1) تصویر پیش‌نمایش `/media/images/600x400/{28,32,30}.jpg` ی شبک نیامد:
//     `apps/smart-org/public/media` این تصاویر را ندارد و سه کادر خالی
//     بدتر از نبودنشان است. جایش یک پیش‌نمایش واقعی با همان توکن‌های رنگ
//     قالب کشیده شده (نوار سایدبار + کارت)، که با خودِ تم عوض می‌شود.
//  2) سوییچ «سایدبار شفاف» ی شبک نیامد: این اپ چنین تنظیمی ندارد (قالب ۴).
//  3) `useMounted` ی `@atlas/ui` اضافه شد — `theme` در SSR نامعلوم است و بی آن
//     اولین رندر کلاینت با سرور فرق می‌کند (hydration mismatch).
'use client'

import { useTheme } from 'next-themes'
import { KeenIcon, useMounted, Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'
import { cn } from '@/lib/utils'

const OPTIONS = [
  { value: 'light', label: 'روشن', icon: 'sun', hint: 'همیشه روشن' },
  { value: 'dark', label: 'تیره', icon: 'moon', hint: 'همیشه تیره' },
  { value: 'system', label: 'سیستم', icon: 'screen', hint: 'پیروی از تنظیم دستگاه' },
] as const

/** پیش‌نمایش کوچک قالب — سایدبار + دو خط محتوا، با توکن‌های همان حالت */
function Preview({ mode }: { mode: 'light' | 'dark' | 'system' }) {
  const base =
    mode === 'dark'
      ? 'bg-zinc-900 border-zinc-700'
      : mode === 'light'
        ? 'bg-white border-zinc-200'
        : 'bg-gradient-to-l from-zinc-900 to-white border-zinc-300'
  const bar = mode === 'dark' ? 'bg-zinc-700' : mode === 'light' ? 'bg-zinc-200' : 'bg-zinc-400'
  return (
    <div className={cn('flex h-[90px] w-full gap-1.5 overflow-hidden rounded-lg border p-2', base)}>
      <div className={cn('h-full w-6 rounded', bar)} />
      <div className="flex flex-1 flex-col gap-1.5">
        <div className={cn('h-2.5 w-2/3 rounded', bar)} />
        <div className={cn('h-2.5 w-full rounded', bar)} />
        <div className={cn('h-2.5 w-1/2 rounded', bar)} />
      </div>
    </div>
  )
}

export function ThemeMode() {
  const { theme, setTheme } = useTheme()
  const mounted = useMounted()

  return (
    <Card>
      <CardHeader>
        <CardTitle>حالت نمایش</CardTitle>
        <span className="text-xs text-secondary-foreground">
          این انتخاب در همین مرورگر ذخیره می‌شود
        </span>
      </CardHeader>
      <CardContent className="lg:py-7.5">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3 lg:gap-7.5">
          {OPTIONS.map((option) => {
            // تا پایان mount هیچ گزینه‌ای «انتخاب‌شده» نشان داده نمی‌شود —
            // وگرنه سرور و کلاینت دو چیز متفاوت رندر می‌کنند.
            const isChecked = mounted && theme === option.value
            return (
              <label
                key={option.value}
                className={cn(
                  'flex cursor-pointer flex-col gap-2 rounded-xl border border-input p-3 transition-colors',
                  isChecked ? 'border-primary border-2' : 'hover:border-primary/50',
                )}
              >
                <input
                  type="radio"
                  name="theme_mode"
                  value={option.value}
                  checked={isChecked}
                  onChange={() => setTheme(option.value)}
                  className="sr-only"
                />
                <Preview mode={option.value} />
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-sm font-medium text-mono">
                    <KeenIcon icon={option.icon} className="text-base" />
                    {option.label}
                  </span>
                  {isChecked && <KeenIcon icon="check-circle" className="text-base text-primary" />}
                </div>
                <span className="text-xs text-secondary-foreground">{option.hint}</span>
              </label>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
