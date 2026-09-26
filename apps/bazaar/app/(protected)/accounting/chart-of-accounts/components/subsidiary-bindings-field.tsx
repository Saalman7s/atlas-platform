// فاز ۲۴ گام ۱ / کارت ۵ — «ابعاد تفصیلی شناور» روی یک حساب سطح معین (ت۶: حداقلِ زندهٔ
// تلهٔ ۱ — فقط انتخاب بُعد و اجباری/اختیاری بودنش، نه CRUD ردیف تفصیلی واقعی).
'use client'

import { useState } from 'react'
import { Button, Checkbox, Input, KeenIcon, Label, Switch } from '@atlas/ui'
import { useCreateSubsidiaryType, useSubsidiaryTypes } from '../hooks/use-subsidiary-types'
import type { AccountFormValues } from '../lib/validation'

export function SubsidiaryBindingsField({
  value,
  onChange,
}: {
  value: NonNullable<AccountFormValues['bindings']>
  onChange: (next: NonNullable<AccountFormValues['bindings']>) => void
}) {
  const { data, isLoading } = useSubsidiaryTypes()
  const createType = useCreateSubsidiaryType()
  const [newTypeName, setNewTypeName] = useState('')

  const types = data?.data?.items ?? []
  const selected = new Map(value.map((b) => [b.subsidiaryTypeId, b.isRequired]))

  function toggle(subsidiaryTypeId: string, checked: boolean) {
    if (checked) {
      onChange([...value, { subsidiaryTypeId, isRequired: false }])
    } else {
      onChange(value.filter((b) => b.subsidiaryTypeId !== subsidiaryTypeId))
    }
  }

  function setRequired(subsidiaryTypeId: string, isRequired: boolean) {
    onChange(value.map((b) => (b.subsidiaryTypeId === subsidiaryTypeId ? { ...b, isRequired } : b)))
  }

  async function handleAddType() {
    const name = newTypeName.trim()
    if (!name) return
    const res = await createType.mutateAsync({ name })
    onChange([...value, { subsidiaryTypeId: res.data.id, isRequired: false }])
    setNewTypeName('')
  }

  return (
    <div className="space-y-2.5 rounded-md border border-border p-3">
      <Label className="text-xs text-muted-foreground">ابعاد تفصیلی شناور</Label>

      {isLoading ? (
        <p className="text-xs text-muted-foreground">در حال بارگذاری…</p>
      ) : types.length === 0 ? (
        <p className="text-xs text-muted-foreground">هنوز هیچ بُعد تفصیلی‌ای ثبت نشده — یکی از پایین اضافه کنید.</p>
      ) : (
        <div className="space-y-2">
          {types.map((type) => {
            const isChecked = selected.has(type.id)
            return (
              <div key={type.id} className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Checkbox
                    id={`subsidiary-type-${type.id}`}
                    checked={isChecked}
                    onCheckedChange={(checked) => toggle(type.id, checked === true)}
                  />
                  <Label htmlFor={`subsidiary-type-${type.id}`} className="cursor-pointer font-normal text-sm">
                    {type.name}
                  </Label>
                </div>
                {isChecked && (
                  <div className="flex items-center gap-1.5">
                    <Label htmlFor={`subsidiary-required-${type.id}`} className="cursor-pointer text-xs text-muted-foreground">
                      اجباری
                    </Label>
                    <Switch
                      id={`subsidiary-required-${type.id}`}
                      checked={selected.get(type.id) ?? false}
                      onCheckedChange={(checked) => setRequired(type.id, checked)}
                    />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      <div className="flex items-center gap-1.5 pt-1.5 border-t border-border">
        <Input
          value={newTypeName}
          onChange={(e) => setNewTypeName(e.target.value)}
          placeholder="بُعد تازه (مثل «شعبه»)"
          className="h-8 text-xs"
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              void handleAddType()
            }
          }}
        />
        <Button type="button" variant="outline" size="sm" disabled={createType.isPending || !newTypeName.trim()} onClick={handleAddType}>
          <KeenIcon icon="plus" className="size-3.5" />
          افزودن
        </Button>
      </div>
    </div>
  )
}
