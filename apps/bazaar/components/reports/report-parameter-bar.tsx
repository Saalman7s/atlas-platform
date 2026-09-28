// فاز ۲۴ گام ۳ / کارت ۲۸ — نوار پارامتر عمومی گزارش (ت۴۶، ت۳۵).
// 🔴 این فایل نباید هیچ نام گزارشی، پارامتری، یا مفهوم حسابداری‌ای داشته باشد.
//    همه چیز از spec می‌آید؛ هیچ اطلاعاتی سخت‌کدنویسی نیست.
'use client'

import * as React from 'react'
import { JalaliDatePicker } from '@atlas/persian-date'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  Checkbox,
  Label,
} from '@atlas/ui'
import type { ReportParameterSpec } from '@/lib/accounting/report/types'

export interface ReportParameterBarProps {
  parameters: ReportParameterSpec[]
  values: Record<string, unknown>
  onChange: (key: string, value: unknown) => void
  disabled?: boolean
}

/** آیا این پارامتر enum چندمقداری است؟ (مثل «statuses» با default آرایه‌ای) */
function isMultiEnum(spec: ReportParameterSpec): boolean {
  return spec.type === 'enum' && Array.isArray(spec.default)
}

/** یک کنترل برای یک پارامتر — کاملاً عمومی، بدون نام گزارش یا مفهوم حسابداری. */
function ParameterControl({
  spec,
  value,
  onChange,
  disabled,
}: {
  spec: ReportParameterSpec
  value: unknown
  onChange: (v: unknown) => void
  disabled?: boolean
}) {
  if (spec.type === 'date') {
    return (
      <JalaliDatePicker
        value={typeof value === 'string' ? value : undefined}
        onChange={onChange}
        placeholder={spec.label}
        disabled={disabled}
      />
    )
  }

  if (spec.type === 'boolean') {
    return (
      <div className="flex items-center gap-2">
        <Switch
          id={`param-${spec.key}`}
          checked={value === true}
          onCheckedChange={onChange}
          disabled={disabled}
        />
        <Label htmlFor={`param-${spec.key}`} className="text-sm cursor-pointer">
          {spec.label}
        </Label>
      </div>
    )
  }

  if (spec.type === 'enum' && isMultiEnum(spec)) {
    const selected = Array.isArray(value) ? (value as string[]) : []
    const options = spec.options ?? []
    return (
      <div className="flex flex-wrap gap-3">
        {options.map((opt) => {
          const checked = selected.includes(opt.value)
          return (
            <div key={opt.value} className="flex items-center gap-1.5">
              <Checkbox
                id={`param-${spec.key}-${opt.value}`}
                checked={checked}
                onCheckedChange={(v) => {
                  const next = v ? [...selected, opt.value] : selected.filter((s) => s !== opt.value)
                  onChange(next)
                }}
                disabled={disabled}
              />
              <Label
                htmlFor={`param-${spec.key}-${opt.value}`}
                className="text-sm cursor-pointer"
              >
                {opt.label}
              </Label>
            </div>
          )
        })}
      </div>
    )
  }

  // enum تک‌مقداری (مثل سطح، مجموعه‌ستون)
  if (spec.type === 'enum') {
    const options = spec.options ?? []
    return (
      <Select
        value={typeof value === 'string' ? value : undefined}
        onValueChange={onChange}
        disabled={disabled}
      >
        <SelectTrigger className="w-40 shrink-0">
          <SelectValue placeholder={spec.label} />
        </SelectTrigger>
        <SelectContent>
          {options.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    )
  }

  // string — ورودی ساده (نادر در گام ۳)
  return null
}

export function ReportParameterBar({
  parameters,
  values,
  onChange,
  disabled,
}: ReportParameterBarProps) {
  if (parameters.length === 0) return null

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 border-b border-border">
      {parameters.map((spec) => (
        <div key={spec.key} className="flex items-center gap-2 text-sm">
          {spec.type !== 'boolean' && (
            <span className="text-muted-foreground whitespace-nowrap">{spec.label}:</span>
          )}
          <ParameterControl
            spec={spec}
            value={values[spec.key]}
            onChange={(v) => onChange(spec.key, v)}
            disabled={disabled}
          />
        </div>
      ))}
    </div>
  )
}
