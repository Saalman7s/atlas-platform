'use client'

import Link from 'next/link'
import {
  Badge,
  Button,
  Card,
  Input,
  KeenIcon,
  Label,
  RadioGroup,
  RadioGroupItem,
} from '@atlas/ui'
import { BarcodeScannerInput } from '../../pos/components/barcode-scanner-input'
import { useMoney } from '@/hooks/use-money'
import type { AssignedBarcode, SelectedProduct } from '../types'

const KIND_LABEL: Record<AssignedBarcode['kind'], string> = {
  UNIT: 'تکی',
  PACK: 'بسته',
  LOCAL: 'محلی',
}

function BarcodeRow({ barcode }: { barcode: AssignedBarcode }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-md border border-border px-3 py-2">
      <span className="font-mono text-sm" dir="ltr">{barcode.barcode}</span>
      <div className="flex items-center gap-1.5">
        {barcode.label && <span className="text-xs text-muted-foreground">{barcode.label}</span>}
        {barcode.kind === 'PACK' && (
          <Badge variant="info" appearance="light" size="sm">{barcode.packQty} عددی</Badge>
        )}
        <Badge variant="secondary" appearance="light" size="sm">{KIND_LABEL[barcode.kind]}</Badge>
      </div>
    </div>
  )
}

interface AssignPanelProps {
  selectedProduct: SelectedProduct | null
  pendingBarcode: string | null
  scanError: string | null
  isAssigning: boolean
  isGeneratingLocal: boolean
  isTogglingNoBarcode: boolean
  kind: 'UNIT' | 'PACK'
  onKindChange: (kind: 'UNIT' | 'PACK') => void
  packQty: string
  onPackQtyChange: (value: string) => void
  label: string
  onLabelChange: (value: string) => void
  onScan: (barcode: string) => void
  onAssignPending: () => void
  onGenerateLocal: () => void
  onNoBarcode: () => void
  onClearSelection: () => void
}

export function AssignPanel({
  selectedProduct,
  pendingBarcode,
  scanError,
  isAssigning,
  isGeneratingLocal,
  isTogglingNoBarcode,
  kind,
  onKindChange,
  packQty,
  onPackQtyChange,
  label,
  onLabelChange,
  onScan,
  onAssignPending,
  onGenerateLocal,
  onNoBarcode,
  onClearSelection,
}: AssignPanelProps) {
  const { formatMoney: fmt } = useMoney()

  return (
    <Card className="p-4 space-y-4">
      <BarcodeScannerInput onScan={onScan} disabled={isAssigning} errorMessage={scanError} />

      <div className="space-y-2 rounded-md border border-border p-3">
        <Label className="text-xs text-muted-foreground">نوع بارکد بعدی که اسکن می‌شود</Label>
        <RadioGroup value={kind} onValueChange={(v) => onKindChange(v as 'UNIT' | 'PACK')} className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <RadioGroupItem value="UNIT" id="kind-unit" />
            <Label htmlFor="kind-unit" className="cursor-pointer font-normal">تکی</Label>
          </div>
          <div className="flex items-center gap-1.5">
            <RadioGroupItem value="PACK" id="kind-pack" />
            <Label htmlFor="kind-pack" className="cursor-pointer font-normal">جعبه/بسته</Label>
          </div>
        </RadioGroup>
        <div className="grid grid-cols-2 gap-2">
          {kind === 'PACK' && (
            <Input
              type="number"
              min={1}
              dir="ltr"
              placeholder="تعداد داخل بسته"
              value={packQty}
              onChange={(e) => onPackQtyChange(e.target.value)}
            />
          )}
          <Input
            placeholder="برچسب (اختیاری): داخلی / بین‌المللی / جعبه ۱۲تایی"
            value={label}
            onChange={(e) => onLabelChange(e.target.value)}
            className={kind === 'PACK' ? '' : 'col-span-2'}
          />
        </div>
      </div>

      {pendingBarcode && !selectedProduct && (
        <div className="rounded-md border border-dashed border-primary/50 bg-primary/5 p-3 text-sm">
          بارکد در انتظار: <span className="font-mono" dir="ltr">{pendingBarcode}</span>
          <br />
          <span className="text-xs text-muted-foreground">یک کالا از فهرست صف انتخاب کنید</span>
        </div>
      )}

      {selectedProduct ? (
        <div className="space-y-3 border-t border-border pt-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-foreground">{selectedProduct.name}</span>
            <Button variant="ghost" size="sm" onClick={onClearSelection}>
              انتخاب کالای دیگر
            </Button>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
            <span dir="ltr">{selectedProduct.sku}</span>
            <span>·</span>
            <span>{fmt(selectedProduct.price)}</span>
          </div>

          <div className="space-y-1.5">
            {selectedProduct.barcodes.length === 0 ? (
              <span className="text-xs text-muted-foreground">هنوز بارکدی ثبت نشده</span>
            ) : (
              selectedProduct.barcodes.map((b) => <BarcodeRow key={b.id} barcode={b} />)
            )}
          </div>

          {pendingBarcode && (
            <Button variant="primary" className="w-full" disabled={isAssigning} onClick={onAssignPending}>
              تخصیص بارکد «{pendingBarcode}» به این کالا
            </Button>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button variant="outline" size="sm" disabled={isGeneratingLocal} onClick={onGenerateLocal}>
              <KeenIcon icon="qr-code" className="me-1.5 size-3.5" />
              بارکد محلی بساز
            </Button>
            <Button variant="outline" size="sm" disabled={isTogglingNoBarcode} onClick={onNoBarcode}>
              این کالا بارکد ندارد
            </Button>
            {selectedProduct.barcodes.length > 0 && (
              <Button variant="outline" size="sm" asChild>
                <Link href={`/barcode-assign/print?ids=${selectedProduct.id}`} target="_blank">
                  <KeenIcon icon="printer" className="me-1.5 size-3.5" />
                  چاپ برچسب
                </Link>
              </Button>
            )}
          </div>
        </div>
      ) : (
        !pendingBarcode && (
          <p className="text-sm text-muted-foreground border-t border-border pt-3">
            بارکد را اسکن کنید یا یک کالا از فهرست صف انتخاب کنید
          </p>
        )
      )}
    </Card>
  )
}
