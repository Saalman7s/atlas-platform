// Source: apps/bazaar/app/(protected)/exhibitions/components/exhibition-form-sheet.tsx
'use client'

import { useState } from 'react'
import {
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@atlas/ui'
import { useCreateStakeholder, useUpdateStakeholder } from '../hooks/use-stakeholders'
import type { StakeholderKind, StakeholderRow } from '../types'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** null یعنی «ذی‌نفع جدید» */
  stakeholder: StakeholderRow | null
}

export function StakeholderFormSheet({ open, onOpenChange, stakeholder }: Props) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{stakeholder ? 'ویرایش ذی‌نفع' : 'ذی‌نفع جدید'}</SheetTitle>
        </SheetHeader>
        {open && (
          <StakeholderForm
            key={stakeholder?.id ?? 'new'}
            stakeholder={stakeholder}
            onDone={() => onOpenChange(false)}
          />
        )}
      </SheetContent>
    </Sheet>
  )
}

function StakeholderForm({
  stakeholder,
  onDone,
}: {
  stakeholder: StakeholderRow | null
  onDone: () => void
}) {
  const [name, setName] = useState(stakeholder?.name ?? '')
  const [kind, setKind] = useState<StakeholderKind>(stakeholder?.kind ?? 'INVESTOR')
  const [managementSharePercent, setManagementSharePercent] = useState(
    stakeholder?.managementSharePercent ?? 0,
  )
  const [title, setTitle] = useState(stakeholder?.title ?? '')
  const [phone, setPhone] = useState(stakeholder?.phone ?? '')

  const createMutation = useCreateStakeholder()
  const updateMutation = useUpdateStakeholder()
  const pending = createMutation.isPending || updateMutation.isPending
  const canSubmit = Boolean(name.trim()) && !pending

  async function handleSubmit() {
    if (!canSubmit) return
    const payload = {
      name: name.trim(),
      kind,
      // سرور هم همین را تحمیل می‌کند (سند بند ۳-۴: سرمایه‌گذار سهم مدیریت ندارد) —
      // این‌جا فقط برای اینکه کاربر عددی که ذخیره نمی‌شود را روی صفحه نبیند
      managementSharePercent: kind === 'INVESTOR' ? 0 : managementSharePercent,
      title: title.trim() || null,
      phone: phone.trim() || null,
    }
    if (stakeholder) {
      await updateMutation.mutateAsync({ id: stakeholder.id, ...payload })
    } else {
      await createMutation.mutateAsync(payload)
    }
    onDone()
  }

  return (
    <>
      <SheetBody className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="stakeholder-name">نام <span className="text-destructive">*</span></Label>
          <Input
            id="stakeholder-name"
            placeholder="نام و نام خانوادگی"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label>نوع</Label>
          <Select value={kind} onValueChange={(v) => setKind(v as StakeholderKind)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="PARTNER">شریک</SelectItem>
              <SelectItem value="INVESTOR">سرمایه‌گذار</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground leading-6">
            «شریک» علاوه بر سهم سرمایه، سهم مدیریت هم دارد و خرید اعتباری به اعتبار او
            انجام می‌شود. «سرمایه‌گذار» فقط سهم سرمایه دارد.
          </p>
        </div>

        {kind === 'PARTNER' && (
          <div className="space-y-1.5">
            <Label htmlFor="stakeholder-share">درصد سهم مدیریت</Label>
            <Input
              id="stakeholder-share"
              type="number"
              dir="ltr"
              min={0}
              max={100}
              value={managementSharePercent}
              onChange={(e) =>
                setManagementSharePercent(Math.min(100, Math.max(0, Number(e.target.value) || 0)))
              }
            />
            {/* اعتبارسنجی مجموع درصدها (Σ شرکا + استخر سرمایه = ۱۰۰) مال گام ۵ است و
                به ProfitShareSetting نیاز دارد که هنوز ساخته نشده */}
            <p className="text-xs text-muted-foreground leading-6">
              درصدی از سود خالص دوره. در محاسبهٔ تقسیم سود (فاز بعد) استفاده می‌شود.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="stakeholder-title">سمت</Label>
            <Input
              id="stakeholder-title"
              placeholder="مثلاً «مدیرعامل»"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="stakeholder-phone">موبایل</Label>
            <Input
              id="stakeholder-phone"
              dir="ltr"
              placeholder="اختیاری"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
        </div>
      </SheetBody>

      <SheetFooter>
        <Button variant="outline" onClick={onDone} disabled={pending}>انصراف</Button>
        <Button variant="primary" disabled={!canSubmit} onClick={handleSubmit}>
          {pending ? 'در حال ذخیره...' : stakeholder ? 'ذخیرهٔ تغییرات' : 'ثبت ذی‌نفع'}
        </Button>
      </SheetFooter>
    </>
  )
}
