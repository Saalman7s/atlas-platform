// فاز ۱۷ گام ۲ (سند بند ۵-۳): ثبت سند هزینه.
//
// ⚠️ رفتار فرم از `kind` **دستهٔ انتخاب‌شده** می‌آید، نه از یک تیک جدا:
//   PRODUCT_COST ⟹ انتخاب فاکتور(های) خرید هدف اجباری است، و مبلغ به نسبت `netAmount`
//                  روی اقلامشان سرشکن می‌شود ⟹ بهای تمام‌شده بالا می‌رود
//   PERIOD_COST  ⟹ اصلاً انتخاب فاکتور نشان داده نمی‌شود
// تصمیم حسابداری یک بار سر تعریف دسته گرفته شده، نه سر هر هزینه.
'use client'

import { useState } from 'react'
import { JalaliDatePicker, toJalali } from '@atlas/persian-date'
import {
  Badge,
  Button,
  Input,
  Label,
  ScrollArea,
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
  Textarea,
} from '@atlas/ui'
import { useMoney } from '@/hooks/use-money'
import { useSuppliers } from '../../purchases/hooks/use-purchases'
import { useConfirmedPurchases, useCreateExpense, useExpenseCategories } from '../hooks/use-expenses'
import { EXPENSE_KIND_LABEL } from '../types'

const NO_SUPPLIER = '__none__'

export function ExpenseFormSheet({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="sm:max-w-lg">
        <SheetHeader><SheetTitle>ثبت هزینه</SheetTitle></SheetHeader>
        {open && <ExpenseForm onDone={() => onOpenChange(false)} />}
      </SheetContent>
    </Sheet>
  )
}

function ExpenseForm({ onDone }: { onDone: () => void }) {
  const { formatMoney: fmt, parseMoneyInput, rialEquivalentHint, display } = useMoney()
  const toInput = (rial: number) => display.unit === 'TOMAN'
    ? Math.round(rial / 10).toLocaleString('en-US')
    : rial.toLocaleString('en-US')
  const categoriesQuery = useExpenseCategories()
  const categories = categoriesQuery.data?.data.items ?? []
  const suppliersQuery = useSuppliers()
  const suppliers = suppliersQuery.data?.data ?? []
  const purchasesQuery = useConfirmedPurchases()
  const purchases = purchasesQuery.data?.data.items ?? []
  const createExpense = useCreateExpense()

  const [expenseCategoryId, setExpenseCategoryId] = useState('')
  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState(0)
  const [occurredAt, setOccurredAt] = useState(new Date().toISOString().slice(0, 10))
  const [supplierId, setSupplierId] = useState(NO_SUPPLIER)
  const [note, setNote] = useState('')
  const [targets, setTargets] = useState<string[]>([])

  const category = categories.find((c) => c.id === expenseCategoryId)
  const isProductCost = category?.kind === 'PRODUCT_COST'

  const canSubmit =
    Boolean(expenseCategoryId) &&
    Boolean(title.trim()) &&
    amount > 0 &&
    Boolean(occurredAt) &&
    (!isProductCost || targets.length > 0) &&
    !createExpense.isPending

  async function handleSubmit() {
    if (!canSubmit) return
    await createExpense.mutateAsync({
      expenseCategoryId,
      title: title.trim(),
      amount,
      occurredAt,
      supplierId: supplierId === NO_SUPPLIER ? null : supplierId,
      note: note.trim() || null,
      targetPurchaseInvoiceIds: isProductCost ? targets : undefined,
    })
    onDone()
  }

  return (
    <>
      <SheetBody className="space-y-4">
        <div className="space-y-1.5">
          <Label>دستهٔ هزینه <span className="text-destructive">*</span></Label>
          <Select
            value={expenseCategoryId}
            onValueChange={(v) => {
              setExpenseCategoryId(v)
              // عوض‌کردن دسته می‌تواند از PRODUCT_COST به PERIOD_COST برود؛ فاکتورهای
              // انتخاب‌شده باید پاک شوند وگرنه سرور با خطای «هزینهٔ دوره سرشکن نمی‌شود» رد می‌کند
              setTargets([])
            }}
          >
            <SelectTrigger><SelectValue placeholder="انتخاب کنید" /></SelectTrigger>
            <SelectContent>
              {categories.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name} — {EXPENSE_KIND_LABEL[c.kind]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {categories.length === 0 && (
            <p className="text-xs text-destructive">
              هنوز دستهٔ هزینه‌ای تعریف نشده — اول از دکمهٔ «دسته‌های هزینه» یکی بسازید.
            </p>
          )}
          {category && (
            <p className="text-xs text-muted-foreground leading-6">
              {isProductCost
                ? 'وارد بهای تمام‌شدهٔ کالا می‌شود — باید روی فاکتور(های) خرید سرشکن شود.'
                : 'مستقیم از سود دوره کم می‌شود — روی بهای تمام‌شدهٔ هیچ کالایی اثر ندارد.'}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="expense-title">عنوان <span className="text-destructive">*</span></Label>
          <Input
            id="expense-title"
            placeholder="مثلاً «حمل بار از تهران»"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="expense-amount">مبلغ <span className="text-destructive">*</span></Label>
            <Input
              id="expense-amount"
              dir="ltr"
              inputMode="numeric"
              value={toInput(amount)}
              onChange={(e) => setAmount(parseMoneyInput(e.target.value) ?? 0)}
            />
            {rialEquivalentHint(amount || null) && (
              <p className="text-[11px] text-muted-foreground">{rialEquivalentHint(amount || null)}</p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label>تاریخ هزینه <span className="text-destructive">*</span></Label>
            <JalaliDatePicker value={occurredAt} onChange={setOccurredAt} />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>طرف حساب</Label>
          <Select value={supplierId} onValueChange={setSupplierId}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_SUPPLIER}>—</SelectItem>
              {suppliers.map((s) => (
                <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {isProductCost && (
          <div className="space-y-1.5">
            <Label>فاکتور(های) خرید هدف <span className="text-destructive">*</span></Label>
            {purchases.length === 0 ? (
              <p className="text-xs text-destructive">
                هیچ فاکتور خرید تأییدشده‌ای نیست — هزینهٔ کالا فقط روی فاکتور تأییدشده
                سرشکن می‌شود.
              </p>
            ) : (
              <ScrollArea className="max-h-56 rounded-md border border-border">
                {purchases.map((invoice) => {
                  const checked = targets.includes(invoice.id)
                  return (
                    <button
                      key={invoice.id}
                      type="button"
                      className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-start text-sm hover:bg-muted ${
                        checked ? 'bg-muted' : ''
                      }`}
                      onClick={() =>
                        setTargets((prev) =>
                          prev.includes(invoice.id)
                            ? prev.filter((id) => id !== invoice.id)
                            : [...prev, invoice.id],
                        )
                      }
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        {checked && <Badge variant="primary" appearance="light" size="sm">✓</Badge>}
                        <span className="truncate">
                          #{invoice.number} · {invoice.supplier?.name ?? '—'}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs text-muted-foreground font-mono">
                        {toJalali(invoice.invoiceDate)} · {fmt(invoice.total)}
                      </span>
                    </button>
                  )
                })}
              </ScrollArea>
            )}
            <p className="text-xs text-muted-foreground leading-6">
              مبلغ به نسبت «مبلغ خالص» هر قلم سرشکن می‌شود و جمع سهم‌ها دقیقاً برابر مبلغ
              هزینه می‌ماند.
            </p>
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="expense-note">توضیح</Label>
          <Textarea
            id="expense-note"
            rows={2}
            placeholder="اختیاری"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
      </SheetBody>

      <SheetFooter>
        <Button variant="outline" onClick={onDone} disabled={createExpense.isPending}>انصراف</Button>
        <Button variant="primary" disabled={!canSubmit} onClick={handleSubmit}>
          {createExpense.isPending ? 'در حال ثبت...' : 'ثبت هزینه'}
        </Button>
      </SheetFooter>
    </>
  )
}
