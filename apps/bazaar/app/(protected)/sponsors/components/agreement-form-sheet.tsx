'use client'

import { useState } from 'react'
import { Button, Input, Label, Sheet, SheetBody, SheetContent, SheetFooter, SheetHeader, SheetTitle } from '@atlas/ui'
import { ExhibitionPicker } from '../../pos/components/exhibition-picker'
import { useMoney } from '@/hooks/use-money'
import { useCreateAgreement } from '../hooks/use-sponsors'
import type { SponsorCompanyRow } from '../types'

interface AgreementFormSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  company: SponsorCompanyRow | null
}

export function AgreementFormSheet({ open, onOpenChange, company }: AgreementFormSheetProps) {
  const { parseMoneyInput, rialEquivalentHint, unitLabel } = useMoney()
  const [exhibitionId, setExhibitionId] = useState<string | null>(null)
  const [companyPercent, setCompanyPercent] = useState('40')
  const [ceilingPerPerson, setCeilingPerPerson] = useState('50000000')
  const createMutation = useCreateAgreement(company?.id ?? '')

  const canSubmit = companyPercent !== '' && ceilingPerPerson !== '' && !createMutation.isPending

  // 🔴 این فیلد مبلغ است، پس ورودی باید از مسیر واحد-آگاه برود، نه Number(...) خام:
  // وقتی «نمایش تومان» روشن است کاربر تومان تایپ می‌کند و ستون ریالی است (PACK §«۴»).
  // زیر حالت ریال، parseMoneyInput روی یک رشتهٔ فقط-رقم عیناً همان Number(...) است.
  const ceilingRial = parseMoneyInput(ceilingPerPerson) ?? 0
  const ceilingHint = rialEquivalentHint(ceilingRial)

  async function handleSubmit() {
    if (!company) return
    await createMutation.mutateAsync({
      exhibitionId,
      companyPercent: Number(companyPercent),
      ceilingPerPerson: ceilingRial,
    })
    onOpenChange(false)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>قرارداد جدید — {company?.name}</SheetTitle>
        </SheetHeader>
        <SheetBody className="space-y-4">
          <div className="space-y-1.5">
            <Label>نمایشگاه (اختیاری — خالی یعنی قاعدهٔ پیش‌فرض این شرکت)</Label>
            <ExhibitionPicker value={exhibitionId} onChange={setExhibitionId} />
          </div>
          <div className="space-y-1.5">
            <Label>سهم شرکت (٪)</Label>
            <Input type="number" min={0} max={100} dir="ltr" value={companyPercent} onChange={(e) => setCompanyPercent(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>سقف مشمول به‌ازای هر نفر ({unitLabel}، در کل نمایشگاه)</Label>
            <Input type="number" min={0} step={1000000} dir="ltr" value={ceilingPerPerson} onChange={(e) => setCeilingPerPerson(e.target.value)} />
            {/* OQ-9 = ب — معادل ریالی زیر فیلد؛ در حالت ریال `null` و چیزی رندر نمی‌شود. */}
            {ceilingHint && <p className="text-xs text-muted-foreground">{ceilingHint}</p>}
          </div>
        </SheetBody>
        <SheetFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={createMutation.isPending}>
            انصراف
          </Button>
          <Button variant="primary" disabled={!canSubmit} onClick={handleSubmit}>
            {createMutation.isPending ? 'در حال ذخیره...' : 'ثبت قرارداد'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
