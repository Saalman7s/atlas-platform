// Source: vendor/metronic/metronic-tailwind-react-concepts/app/store-inventory/all-stock/page.tsx (container-fluid + grid)
// انحراف عمدی: all-stock عنوان ندارد (فقط کارت‌های موجودی + جدول)؛ عنوان از الگوی سایر
// صفحه‌های concepts (مثل category-list) اضافه شد چون این صفحه در ToolbarMenu نیست و
// بدون عنوان اپراتور نمی‌فهمد کجاست
'use client'

import { useState } from 'react'
import { Container } from '@atlas/ui'
import { AssignPanel } from './components/assign-panel'
import { QueueList } from './components/queue-list'
import { useAssignBarcode, useGenerateLocalBarcode, useQueue, useSetNoBarcode } from './hooks/use-barcode-assign'
import { useDebouncedSearch } from '../products/hooks/use-debounced-search'
import type { QueueProduct, SelectedProduct } from './types'

function toSelectedProduct(product: SelectedProduct | QueueProduct): SelectedProduct {
  if ('barcodes' in product) return product
  return { id: product.id, name: product.name, sku: product.sku, price: product.price, unit: product.unit, noBarcode: false, barcodes: [] }
}

export default function BarcodeAssignPage() {
  const { search, debouncedSearch, setSearch } = useDebouncedSearch()
  const { data, isLoading } = useQueue(debouncedSearch)
  const items: QueueProduct[] = data?.data ?? []

  const [selectedProduct, setSelectedProduct] = useState<SelectedProduct | null>(null)
  const [pendingBarcode, setPendingBarcode] = useState<string | null>(null)
  const [scanError, setScanError] = useState<string | null>(null)
  const [kind, setKind] = useState<'UNIT' | 'PACK'>('UNIT')
  const [packQty, setPackQty] = useState('1')
  const [label, setLabel] = useState('')

  const assignMutation = useAssignBarcode()
  const localMutation = useGenerateLocalBarcode()
  const noBarcodeMutation = useSetNoBarcode()

  function resetKind() {
    setKind('UNIT')
    setPackQty('1')
    setLabel('')
  }

  async function assign(productId: string, barcode: string) {
    try {
      const res = await assignMutation.mutateAsync({
        productId,
        barcode,
        kind,
        packQty: kind === 'PACK' ? parseInt(packQty, 10) || 1 : undefined,
        label: label || undefined,
      })
      setSelectedProduct(res.data)
      setPendingBarcode(null)
      setScanError(null)
      resetKind()
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'تخصیص بارکد ناموفق بود')
    }
  }

  function handleScan(barcode: string) {
    if (selectedProduct) {
      void assign(selectedProduct.id, barcode)
    } else {
      setPendingBarcode(barcode)
      setScanError(null)
    }
  }

  function handleSelectFromQueue(product: QueueProduct) {
    const selected = toSelectedProduct(product)
    setSelectedProduct(selected)
    setScanError(null)
    if (pendingBarcode) {
      void assign(product.id, pendingBarcode)
    }
  }

  async function handleNoBarcode() {
    if (!selectedProduct) return
    await noBarcodeMutation.mutateAsync({ productId: selectedProduct.id, noBarcode: true })
    setSelectedProduct(null)
    setPendingBarcode(null)
  }

  async function handleGenerateLocal() {
    if (!selectedProduct) return
    const res = await localMutation.mutateAsync({ productId: selectedProduct.id, label: label || undefined })
    setSelectedProduct(res.data)
  }

  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <div className="flex flex-col">
        <h3 className="text-xl font-semibold text-foreground">تخصیص بارکد</h3>
        <span className="text-sm text-muted-foreground">
          بارکد را اسکن کنید، بعد کالای متناظر را از صف انتخاب کنید
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 lg:gap-7.5 items-start">
        <AssignPanel
          selectedProduct={selectedProduct}
          pendingBarcode={pendingBarcode}
          scanError={scanError}
          isAssigning={assignMutation.isPending}
          isGeneratingLocal={localMutation.isPending}
          isTogglingNoBarcode={noBarcodeMutation.isPending}
          kind={kind}
          onKindChange={setKind}
          packQty={packQty}
          onPackQtyChange={setPackQty}
          label={label}
          onLabelChange={setLabel}
          onScan={handleScan}
          onAssignPending={() => {
            if (selectedProduct && pendingBarcode) void assign(selectedProduct.id, pendingBarcode)
          }}
          onGenerateLocal={handleGenerateLocal}
          onNoBarcode={handleNoBarcode}
          onClearSelection={() => setSelectedProduct(null)}
        />

        <QueueList
          search={search}
          onSearchChange={setSearch}
          items={items}
          isLoading={isLoading}
          selectedProductId={selectedProduct?.id ?? null}
          onSelect={handleSelectFromQueue}
        />
      </div>
    </Container>
  )
}
