'use client'

import { useState } from 'react'
import { Button, Input, Label, Sheet, SheetBody, SheetContent, SheetFooter, SheetHeader, SheetTitle } from '@atlas/ui'
import { ExhibitionPicker } from '../../pos/components/exhibition-picker'
import { useCreateAgreement } from '../hooks/use-sponsors'
import type { SponsorCompanyRow } from '../types'

interface AgreementFormSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  company: SponsorCompanyRow | null
}

export function AgreementFormSheet({ open, onOpenChange, company }: AgreementFormSheetProps) {
  const [exhibitionId, setExhibitionId] = useState<string | null>(null)
  const [companyPercent, setCompanyPercent] = useState('40')
  const [discountPercent, setDiscountPercent] = useState('20')
  const [ceilingPerPerson, setCeilingPerPerson] = useState('5000000')
  const createMutation = useCreateAgreement(company?.id ?? '')

  const canSubmit =
    companyPercent !== '' && discountPercent !== '' && ceilingPerPerson !== '' && !createMutation.isPending

  async function handleSubmit() {
    if (!company) return
    await createMutation.mutateAsync({
      exhibitionId,
      companyPercent: Number(companyPercent),
      discountPercent: Number(discountPercent),
      ceilingPerPerson: Number(ceilingPerPerson),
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
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>سهم شرکت (٪)</Label>
              <Input type="number" min={0} max={100} dir="ltr" value={companyPercent} onChange={(e) => setCompanyPercent(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>تخفیف ما (٪)</Label>
              <Input type="number" min={0} max={100} dir="ltr" value={discountPercent} onChange={(e) => setDiscountPercent(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>سقف مشمول به‌ازای هر نفر (تومان، در کل نمایشگاه)</Label>
            <Input type="number" min={0} step={100000} dir="ltr" value={ceilingPerPerson} onChange={(e) => setCeilingPerPerson(e.target.value)} />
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
