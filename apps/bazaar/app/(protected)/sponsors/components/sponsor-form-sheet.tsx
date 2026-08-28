// Source: apps/bazaar/app/(protected)/brands/components/brand-form-sheet.tsx (همان الگو، بدون ویرایش نام اینجا)
'use client'

import { useState } from 'react'
import { Button, Input, Label, Sheet, SheetBody, SheetContent, SheetFooter, SheetHeader, SheetTitle } from '@atlas/ui'
import { useCreateSponsorCompany } from '../hooks/use-sponsors'

export function SponsorFormSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [name, setName] = useState('')
  const createMutation = useCreateSponsorCompany()

  async function handleSubmit() {
    if (!name.trim()) return
    await createMutation.mutateAsync({ name: name.trim() })
    setName('')
    onOpenChange(false)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>شرکت پشتیبان جدید</SheetTitle>
        </SheetHeader>
        <SheetBody>
          <div className="space-y-1.5">
            <Label htmlFor="sponsor-name">
              نام شرکت <span className="text-destructive">*</span>
            </Label>
            <Input id="sponsor-name" placeholder="مثلاً «شرکت گاز»" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
        </SheetBody>
        <SheetFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={createMutation.isPending}>
            انصراف
          </Button>
          <Button variant="primary" disabled={!name.trim() || createMutation.isPending} onClick={handleSubmit}>
            {createMutation.isPending ? 'در حال ذخیره...' : 'ثبت شرکت'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
