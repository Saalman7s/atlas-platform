'use client'

import { useRef, useState } from 'react'
import {
  Button,
  Input,
  KeenIcon,
  Label,
  RadioGroup,
  RadioGroupItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@atlas/ui'
import { useMoney } from '@/hooks/use-money'
import { useImportCategories, useSuppliers } from '../hooks/use-import'
import type { ImportBatchCurrency } from '../types'

interface UploadFormProps {
  onSubmit: (file: File, supplierName: string, categoryId: string, currency: ImportBatchCurrency) => void
  isSubmitting: boolean
}

export function UploadForm({ onSubmit, isSubmitting }: UploadFormProps) {
  const { data } = useSuppliers()
  const suppliers = data?.data ?? []
  const categoriesQuery = useImportCategories()
  const categories = categoriesQuery.data?.data.items ?? []
  const [supplierName, setSupplierName] = useState('')
  const [categoryId, setCategoryId] = useState('')
  // OQ-10 = ج: پیش‌فرض رادیو از تنظیم نمایش می‌آید — وقتی سازمان تومان نشان می‌دهد، فاکتور
  // فروشنده هم احتمالاً تومان است. این تنها استثنای PACK §«۴» (تنظیم نمایش به مسیر ذخیره می‌رسد).
  // 🔴 NQ-2: با پیش‌فرض OQ-8 (سه نصب موجود = نمایش تومان)، این رادیو از RIAL به TOMAN تغییر
  // می‌کند — در حالی که parse-invoice.ts:42 می‌گوید بیشتر فاکتورها ریال هستند. ۰۴ گزینهٔ «ج»
  // را انتخاب کرده؛ تبعات NQ-2 برای ۰۴ مستند شده.
  const { display } = useMoney()
  const [currency, setCurrency] = useState<ImportBatchCurrency>(display.unit)
  const [file, setFile] = useState<File | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const canSubmit = Boolean(file) && supplierName.trim().length > 0 && Boolean(categoryId) && !isSubmitting

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="import-supplier">نام فروشنده</Label>
        <Input
          id="import-supplier"
          list="import-suppliers-list"
          placeholder="نام فروشنده را انتخاب یا تایپ کنید"
          value={supplierName}
          onChange={(e) => setSupplierName(e.target.value)}
        />
        <datalist id="import-suppliers-list">
          {suppliers.map((s) => (
            <option key={s.id} value={s.name} />
          ))}
        </datalist>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="import-category">
          دسته‌بندی — روی همهٔ ردیف‌های این فاکتور اعمال می‌شود
        </Label>
        <Select value={categoryId} onValueChange={setCategoryId}>
          <SelectTrigger id="import-category">
            <SelectValue placeholder="انتخاب دسته‌بندی" />
          </SelectTrigger>
          <SelectContent>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2 rounded-md border border-border p-3">
        <Label className="text-xs text-muted-foreground">واحد پول فاکتور</Label>
        <RadioGroup
          value={currency}
          onValueChange={(v) => setCurrency(v as ImportBatchCurrency)}
          className="flex items-center gap-4"
        >
          <div className="flex items-center gap-1.5">
            <RadioGroupItem value="RIAL" id="currency-rial" />
            <Label htmlFor="currency-rial" className="cursor-pointer font-normal">ریال (پیش‌فرض)</Label>
          </div>
          <div className="flex items-center gap-1.5">
            <RadioGroupItem value="TOMAN" id="currency-toman" />
            <Label htmlFor="currency-toman" className="cursor-pointer font-normal">تومان</Label>
          </div>
        </RadioGroup>
      </div>

      <div className="space-y-1.5">
        <Label>فایل PDF فاکتور</Label>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf"
          className="hidden"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" onClick={() => inputRef.current?.click()}>
            <KeenIcon icon="file" className="me-2 size-4" />
            انتخاب فایل
          </Button>
          {file && <span className="text-sm text-muted-foreground">{file.name}</span>}
        </div>
      </div>

      <Button
        variant="primary"
        disabled={!canSubmit}
        onClick={() => file && onSubmit(file, supplierName.trim(), categoryId, currency)}
      >
        {isSubmitting ? 'در حال استخراج...' : 'استخراج و پیش‌نمایش'}
      </Button>
    </div>
  )
}
