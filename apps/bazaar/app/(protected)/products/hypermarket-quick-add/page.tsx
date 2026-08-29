// Source: apps/bazaar/app/(protected)/barcode-assign/page.tsx (Container + Toolbar + جریان اسکن)
'use client'

import { useState } from 'react'
import { Container, Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { toast } from 'sonner'
import { useSupplierOptions } from '../hooks/use-products'
import { QuickAddPanel } from './components/quick-add-panel'
import { useFindOrCreateSupplier, useQuickAddLookup, useQuickAddProduct } from './hooks/use-hypermarket-quick-add'

export default function HypermarketQuickAddPage() {
  const [barcode, setBarcode] = useState<string | null>(null)
  const [scanMessage, setScanMessage] = useState<string | null>(null)
  const [isFromKalapix, setIsFromKalapix] = useState(false)
  const [name, setName] = useState('')
  const [brandName, setBrandName] = useState('')
  const [description, setDescription] = useState('')
  const [price, setPrice] = useState<number | null>(null)
  // بند ۲ سند: آخرین تأمین‌کنندهٔ انتخاب‌شده پیش‌فرض قلم بعدی می‌ماند — عمداً روی resetForm پاک نمی‌شود
  const [supplierName, setSupplierName] = useState('')

  const { data: suppliersData } = useSupplierOptions()
  const supplierNames = (suppliersData?.data ?? []).map((s) => s.name)

  const lookupMutation = useQuickAddLookup()
  const findOrCreateSupplier = useFindOrCreateSupplier()
  const createMutation = useQuickAddProduct()

  const hasPendingItem = Boolean(barcode) && !scanMessage
  const canSubmit =
    hasPendingItem && name.trim().length > 0 && supplierName.trim().length > 0 && price !== null && price >= 0

  function resetForm() {
    setBarcode(null)
    setScanMessage(null)
    setIsFromKalapix(false)
    setName('')
    setBrandName('')
    setDescription('')
    setPrice(null)
  }

  async function handleScan(scanned: string) {
    setScanMessage(null)
    try {
      const res = await lookupMutation.mutateAsync(scanned)
      const data = res.data

      if (data.status === 'duplicate') {
        setBarcode(null)
        setScanMessage(`این بارکد قبلاً برای «${data.product?.name}» ثبت شده است`)
        return
      }

      setBarcode(data.barcode)
      if (data.status === 'found') {
        setName(data.name ?? '')
        setBrandName(data.brandName ?? '')
        setDescription(data.description ?? '')
        setIsFromKalapix(true)
      } else {
        setName('')
        setBrandName('')
        setDescription('')
        setIsFromKalapix(false)
      }
    } catch (err) {
      setScanMessage(err instanceof Error ? err.message : 'خطا در بررسی بارکد')
    }
  }

  async function handleSubmit() {
    if (!barcode || price === null) return
    try {
      const supplier = await findOrCreateSupplier.mutateAsync(supplierName.trim())
      const created = await createMutation.mutateAsync({
        barcode,
        name: name.trim(),
        brandName: brandName.trim() || null,
        supplierId: supplier.data.id,
        price,
      })
      toast.success(`«${created.data.name}» ثبت شد — بارکد بعدی را اسکن کنید`)
      resetForm()
    } catch {
      // خطا توسط toast داخل useMutation‌ها نمایش داده می‌شود
    }
  }

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>ثبت سریع کالای هایپرمارکت</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              بارکد را اسکن کنید — نام و برند در صورت وجود از کالاپیکس پر می‌شود
            </p>
          </ToolbarHeading>
        </Toolbar>
      </Container>

      <Container>
        <div className="max-w-xl">
          <QuickAddPanel
            scanMessage={scanMessage}
            isLookingUp={lookupMutation.isPending}
            hasPendingItem={hasPendingItem}
            isFromKalapix={isFromKalapix}
            name={name}
            onNameChange={setName}
            brandName={brandName}
            onBrandNameChange={setBrandName}
            description={description}
            price={price}
            onPriceChange={setPrice}
            supplierName={supplierName}
            onSupplierNameChange={setSupplierName}
            supplierNames={supplierNames}
            isSubmitting={findOrCreateSupplier.isPending || createMutation.isPending}
            canSubmit={canSubmit}
            onScan={handleScan}
            onSubmit={handleSubmit}
            onCancel={resetForm}
          />
        </div>
      </Container>
    </>
  )
}
