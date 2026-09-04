// فاز ۱۷ گام ۲ — مدیریت دسته‌های هزینه.
//
// ⚠️ نوع دسته (`kind`) بعد از ثبت اولین هزینه قابل تغییر نیست (سرور ۴۰۹ می‌دهد): عوض‌کردنش
// یعنی همهٔ هزینه‌های گذشتهٔ آن دسته یک‌شبه معنای حسابداری‌شان عوض می‌شود بدون اینکه
// سرشکن‌های ثبت‌شده تغییر کنند.
'use client'

import { useState } from 'react'
import {
  Badge,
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
  SheetHeader,
  SheetTitle,
  Skeleton,
  Switch,
} from '@atlas/ui'
import {
  useCreateExpenseCategory,
  useExpenseCategories,
  useUpdateExpenseCategory,
} from '../hooks/use-expenses'
import { EXPENSE_KIND_LABEL, type ExpenseKind } from '../types'

export function ExpenseCategorySheet({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="sm:max-w-lg">
        <SheetHeader><SheetTitle>دسته‌های هزینه</SheetTitle></SheetHeader>
        {open && <CategoryBody />}
      </SheetContent>
    </Sheet>
  )
}

function CategoryBody() {
  const { data, isLoading } = useExpenseCategories(true)
  const categories = data?.data.items ?? []
  const createCategory = useCreateExpenseCategory()
  const updateCategory = useUpdateExpenseCategory()

  const [name, setName] = useState('')
  const [kind, setKind] = useState<ExpenseKind>('PRODUCT_COST')

  const canSubmit = Boolean(name.trim()) && !createCategory.isPending

  return (
    <SheetBody className="space-y-5">
      <div className="space-y-3 rounded-md border border-border p-4">
        <div className="space-y-1.5">
          <Label htmlFor="category-name">نام دستهٔ جدید</Label>
          <Input
            id="category-name"
            placeholder="مثلاً «حمل ورودی» یا «اجاره»"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label>نوع</Label>
          <Select value={kind} onValueChange={(v) => setKind(v as ExpenseKind)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="PRODUCT_COST">هزینهٔ محصول — وارد بهای تمام‌شده</SelectItem>
              <SelectItem value="PERIOD_COST">هزینهٔ دوره — مستقیم از سود</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground leading-6">
            «هزینهٔ محصول»: حمل ورودی، گمرک، بسته‌بندی، لیبل. «هزینهٔ دوره»: اجاره، حقوق،
            تبلیغات، حمل فروش. این انتخاب بعد از ثبت اولین هزینه قابل تغییر نیست.
          </p>
        </div>
        <Button
          variant="primary"
          size="sm"
          disabled={!canSubmit}
          onClick={async () => {
            await createCategory.mutateAsync({ name: name.trim(), kind })
            setName('')
          }}
        >
          {createCategory.isPending ? 'در حال ثبت...' : 'افزودن دسته'}
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
        </div>
      ) : categories.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-4">هنوز دسته‌ای ساخته نشده.</p>
      ) : (
        <div className="space-y-2">
          {categories.map((category) => (
            <div
              key={category.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-sm truncate">{category.name}</span>
                <Badge
                  variant={category.kind === 'PRODUCT_COST' ? 'primary' : 'secondary'}
                  appearance="light"
                  size="sm"
                >
                  {EXPENSE_KIND_LABEL[category.kind]}
                </Badge>
              </div>
              <Switch
                checked={category.isActive}
                aria-label={`فعال بودن ${category.name}`}
                onCheckedChange={(checked) =>
                  updateCategory.mutate({ id: category.id, isActive: checked })
                }
              />
            </div>
          ))}
        </div>
      )}
    </SheetBody>
  )
}
