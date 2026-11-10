'use client'

import { Suspense, useCallback, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button, KeenIcon } from '@atlas/ui'
import { SupplierFormSheet } from './supplier-form-sheet'

/**
 * ق۳ فاز ۲۷ کارت ۲۶: «ایجاد تأمین‌کننده»ی سایدبار به /suppliers?new=1 می‌رود و باید
 * همین کشوی ایجادِ موجود را باز کند — فرم تازه‌ای ساخته نشد. (همان الگوی
 * app/(protected)/products/page.tsx)
 *
 * پارامتر پس از باز شدن از URL پاک می‌شود، چون وگرنه کاربری که کشو را می‌بندد و باز
 * همان آیتم منو را می‌زند هیچ تغییری در URL نمی‌دید و کشو دیگر باز نمی‌شد.
 *
 * `useSearchParams` در App Router به Suspense boundary نیاز دارد.
 */
function OpenCreateOnNewParam({ onOpen }: { onOpen: () => void }) {
  const router = useRouter()
  const searchParams = useSearchParams()

  useEffect(() => {
    if (searchParams.get('new') !== '1') return
    onOpen()
    const rest = new URLSearchParams(searchParams.toString())
    rest.delete('new')
    const query = rest.toString()
    router.replace(query ? `/suppliers?${query}` : '/suppliers', { scroll: false })
  }, [searchParams, router, onOpen])

  return null
}

export function NewSupplierButton() {
  const [open, setOpen] = useState(false)
  const openCreate = useCallback(() => setOpen(true), [])

  return (
    <>
      <Suspense fallback={null}>
        <OpenCreateOnNewParam onOpen={openCreate} />
      </Suspense>
      <Button variant="mono" onClick={() => setOpen(true)}>
        <KeenIcon icon="plus" className="size-4" />
        تأمین‌کنندهٔ جدید
      </Button>
      <SupplierFormSheet mode="new" open={open} onOpenChange={setOpen} />
    </>
  )
}
