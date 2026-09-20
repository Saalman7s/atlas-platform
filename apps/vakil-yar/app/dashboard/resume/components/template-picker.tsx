'use client'

// انتخابگر قالب رزومه + پیش‌نمایش زنده — رجوع به بخش الف-۴ (بند ۴) در
// docs/vakil-yar/features/resume-templates-and-content.md.
// «زنده» یعنی جابه‌جایی بین چهار قالب فوراً و بدون رفرش صفحه اتفاق می‌افتد — محتوای
// پیش‌نمایش از آخرین داده‌ی ذخیره‌شده‌ی پروفایل می‌آید (فیلدهای فرم تا «ذخیره‌ی
// پیش‌نویس» در پیش‌نمایش نیستند)، اما قالب انتخابی همین‌جا و آنی عوض می‌شود.
// کامپوننت‌های قالب از app/vakil/[slug]/templates می‌آیند — همان چیزی که صفحه‌ی عمومی
// رندر می‌کند؛ دو پیاده‌سازی جدا نداریم.
import { useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'
import { RESUME_TEMPLATES, type ResumeTemplateKey } from '@/lib/resume/constants'
import { getResumeTemplate } from '@/app/vakil/[slug]/templates'
import type { ResumeProfile } from '@/app/vakil/[slug]/components/types'

interface TemplatePickerProps {
  value: ResumeTemplateKey
  onChange: (key: ResumeTemplateKey) => void
  previewProfile: ResumeProfile
  roleKey: string
  disabled?: boolean
}

export function TemplatePicker({ value, onChange, previewProfile, roleKey, disabled }: TemplatePickerProps) {
  const PreviewTemplate = useMemo(() => getResumeTemplate(value), [value])

  return (
    <Card>
      <CardHeader>
        <CardTitle>قالب رزومه</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" role="radiogroup" aria-label="انتخاب قالب رزومه">
          {RESUME_TEMPLATES.map((t) => (
            <button
              key={t.value}
              type="button"
              role="radio"
              aria-checked={value === t.value}
              disabled={disabled}
              onClick={() => onChange(t.value)}
              className={`rounded-lg border p-3 text-start transition-colors ${
                value === t.value ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'border-border hover:bg-muted'
              } disabled:cursor-not-allowed disabled:opacity-60`}
            >
              <span className="block text-sm font-semibold">{t.label}</span>
              <span className="mt-1 block text-xs text-muted-foreground">{t.description}</span>
            </button>
          ))}
        </div>

        <div className="rounded-lg border bg-muted/30 p-2">
          <p className="mb-2 px-1 text-xs text-muted-foreground">
            پیش‌نمایش زنده — بر اساس آخرین اطلاعات ذخیره‌شده‌ی این رزومه
          </p>
          <div className="max-h-[560px] overflow-auto rounded-md border bg-background p-4">
            <div className="origin-top scale-[0.82] sm:scale-90">
              <PreviewTemplate profile={previewProfile} roleKey={roleKey} />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
