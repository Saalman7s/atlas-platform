'use client'

import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Badge,
  Button,
  Input,
  Label,
  KeenIcon,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsList,
  TabsTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetBody,
  SheetFooter,
  EmptyState,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
  StatTile,
} from '@atlas/ui'
import { JalaliDatePicker, toJalali, getJalaliYear, getJalaliMonth } from '@atlas/persian-date'
import type { RoleKey, TransactionType } from '@/lib/db'
import { JALALI_MONTHS, TRANSACTION_CATEGORIES, roleKeyLabels } from '@/lib/finance/labels'

// مبلغ‌ها در دیتابیس به ریال ذخیره می‌شوند (Transaction.amount Int // ریال). چون سراسر
// این اپ (case-finance-panel.tsx و همین صفحه پیش از این تسک) مبلغ را به ریال نشان می‌دهد
// نه تومان، همان قرارداد را نگه می‌داریم تا بین صفحات ناهماهنگی UI پیش نیاید — تبدیل به
// تومان عمداً انجام نشده (رجوع به گزارش نشست E).
const toFaDigits = (n: number | string) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
const rial = (n: number) => toFaDigits(n.toLocaleString('en-US')) + ' ریال'

const chartConfig = {
  درآمد: { label: 'درآمد', color: 'var(--color-green-500)' },
  هزینه: { label: 'هزینه', color: 'var(--color-destructive)' },
} satisfies ChartConfig

export type FinanceMemberOption = { membershipId: string; fullName: string; roleKey: RoleKey }
export type FinanceClientOption = { id: string; fullName: string }

export type FinanceTransactionRow = {
  id: string
  type: TransactionType
  amount: number
  description: string | null
  category: string | null
  occurredAt: string
  membershipId: string
  client: { id: string; fullName: string } | null
  case: { id: string; caseNumber: string } | null
  membership: { id: string; user: { id: string; fullName: string } }
}

const ALL = 'ALL'

export function FinancePanel({
  scope,
  initialTransactions,
  members,
  clients,
  currentMembershipId,
}: {
  scope: 'personal' | 'office'
  initialTransactions: FinanceTransactionRow[]
  members: FinanceMemberOption[]
  clients: FinanceClientOption[]
  currentMembershipId: string
}) {
  const [transactions, setTransactions] = useState<FinanceTransactionRow[]>(initialTransactions)
  const [loading, setLoading] = useState(false)
  const [typeFilter, setTypeFilter] = useState<'ALL' | TransactionType>('ALL')
  const [memberFilter, setMemberFilter] = useState<string>(ALL)
  const [fromDate, setFromDate] = useState<string | undefined>(undefined)
  const [toDate, setToDate] = useState<string | undefined>(undefined)

  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({
    type: 'EXPENSE' as TransactionType,
    amount: '',
    description: '',
    category: '' as string,
    clientId: '' as string,
    membershipId: currentMembershipId,
  })

  // بازخوانی از سرور وقتی فیلتری تغییر کند — دامنه‌ی دیدپذیری (شخصی/دفتر) خودِ سرویس
  // سمت سرور اعمال می‌کند (lib/finance/finance-service.ts)، اینجا فقط پارامتر می‌فرستیم.
  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      setLoading(true)
      try {
        const params = new URLSearchParams()
        if (typeFilter !== ALL) params.set('type', typeFilter)
        if (scope === 'office' && memberFilter !== ALL) params.set('membershipId', memberFilter)
        if (fromDate) params.set('fromDate', fromDate)
        if (toDate) params.set('toDate', toDate)

        const res = await fetch(`/api/finance/transactions?${params.toString()}`, { signal: controller.signal })
        const json = await res.json()
        if (json.success) setTransactions(json.transactions)
      } catch (error) {
        if (!(error instanceof DOMException && error.name === 'AbortError')) {
          console.error('Finance filter fetch error:', error)
        }
      } finally {
        setLoading(false)
      }
    }
    load()
    return () => controller.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typeFilter, memberFilter, fromDate, toDate, scope])

  const income = useMemo(() => transactions.filter((t) => t.type === 'INCOME').reduce((s, t) => s + t.amount, 0), [transactions])
  const expense = useMemo(() => transactions.filter((t) => t.type === 'EXPENSE').reduce((s, t) => s + t.amount, 0), [transactions])
  const balance = income - expense

  // روند ماهانه — گروه‌بندی بر اساس سال/ماه جلالی (getJalaliYear/getJalaliMonth)، ۶ ماه اخیرِ
  // موجود در داده‌ی فعلی (نه لزوماً ۶ ماه تقویمی اخیر، چون بازه‌ی فیلتر می‌تواند قدیمی‌تر باشد).
  const monthlyTrend = useMemo(() => {
    const buckets = new Map<string, { key: string; year: number; month: number; درآمد: number; هزینه: number }>()
    for (const t of transactions) {
      const d = new Date(t.occurredAt)
      const year = getJalaliYear(d)
      const month = getJalaliMonth(d)
      const key = `${year}-${month}`
      if (!buckets.has(key)) buckets.set(key, { key, year, month, درآمد: 0, هزینه: 0 })
      const bucket = buckets.get(key)!
      if (t.type === 'INCOME') bucket.درآمد += t.amount
      else bucket.هزینه += t.amount
    }
    return [...buckets.values()]
      .sort((a, b) => (a.year - b.year) || (a.month - b.month))
      .slice(-6)
      .map((b) => ({ name: `${JALALI_MONTHS[b.month - 1]} ${toFaDigits(b.year)}`, درآمد: b.درآمد, هزینه: b.هزینه }))
  }, [transactions])

  // خلاصه‌ی «حساب دفتر و پرسنل» به تفکیک عضو — فقط وقتی فیلتر عضو خاصی انتخاب نشده باشد.
  const memberBreakdown = useMemo(() => {
    if (scope !== 'office' || memberFilter !== ALL) return []
    const totals = new Map<string, { membershipId: string; fullName: string; income: number; expense: number }>()
    for (const t of transactions) {
      const key = t.membershipId
      if (!totals.has(key)) totals.set(key, { membershipId: key, fullName: t.membership.user.fullName, income: 0, expense: 0 })
      const row = totals.get(key)!
      if (t.type === 'INCOME') row.income += t.amount
      else row.expense += t.amount
    }
    return [...totals.values()].sort((a, b) => (b.income - b.expense) - (a.income - a.expense))
  }, [transactions, scope, memberFilter])

  async function submit() {
    const numericAmount = Number(form.amount)
    if (!numericAmount || numericAmount <= 0) {
      toast.error('مبلغ باید بزرگ‌تر از صفر باشد')
      return
    }
    setBusy(true)
    try {
      const res = await fetch('/api/finance/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: form.type,
          amount: numericAmount,
          description: form.description || undefined,
          category: form.category || undefined,
          clientId: form.clientId || undefined,
          membershipId: scope === 'office' ? form.membershipId : undefined,
        }),
      })
      const json = await res.json()
      if (!json.success) {
        toast.error(json.error || 'خطا در ثبت تراکنش')
        return
      }
      toast.success('تراکنش ثبت شد')
      setTransactions((prev) => [json.transaction, ...prev])
      setOpen(false)
      setForm({ type: 'EXPENSE', amount: '', description: '', category: '', clientId: '', membershipId: currentMembershipId })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatTile label="درآمد بازه‌ی انتخابی" value={rial(income)} tone="success" />
        <StatTile label="هزینه بازه‌ی انتخابی" value={rial(expense)} tone="danger" />
        <StatTile
          label="مانده"
          value={rial(balance)}
          tone={balance >= 0 ? 'success' : 'danger'}
          hint="درآمد منهای هزینه"
        />
      </div>

      <Card>
        <CardHeader><CardTitle>روند ماهانه (ریال)</CardTitle></CardHeader>
        <CardContent>
          {monthlyTrend.length === 0 ? (
            <EmptyState art="chart" title="داده‌ای برای نمودار نیست" description="در بازه‌ی انتخاب‌شده تراکنشی ثبت نشده." />
          ) : (
            <ChartContainer config={chartConfig} className="h-[240px] w-full">
              <AreaChart data={monthlyTrend}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} />
                <YAxis tickLine={false} axisLine={false} width={40} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Area type="monotone" dataKey="درآمد" stroke="var(--color-green-500)" fill="var(--color-green-500)" fillOpacity={0.15} strokeWidth={2} />
                <Area type="monotone" dataKey="هزینه" stroke="var(--color-destructive)" fill="var(--color-destructive)" fillOpacity={0.12} strokeWidth={2} />
              </AreaChart>
            </ChartContainer>
          )}
        </CardContent>
      </Card>

      {memberBreakdown.length > 0 && (
        <Card>
          <CardHeader><CardTitle>خلاصه به تفکیک عضو</CardTitle></CardHeader>
          <CardContent className="kt-scroll-x">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>عضو</TableHead>
                  <TableHead className="text-end">درآمد</TableHead>
                  <TableHead className="text-end">هزینه</TableHead>
                  <TableHead className="text-end">مانده</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {memberBreakdown.map((m) => (
                  <TableRow key={m.membershipId}>
                    <TableCell className="text-sm font-medium">{m.fullName}</TableCell>
                    <TableCell className="text-end text-sm whitespace-nowrap">{rial(m.income)}</TableCell>
                    <TableCell className="text-end text-sm whitespace-nowrap">{rial(m.expense)}</TableCell>
                    <TableCell className="text-end text-sm font-medium whitespace-nowrap">{rial(m.income - m.expense)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
          <CardTitle>تراکنش‌ها</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <Tabs value={typeFilter} onValueChange={(v) => setTypeFilter(v as typeof typeFilter)}>
              <TabsList size="sm">
                <TabsTrigger value="ALL">همه</TabsTrigger>
                <TabsTrigger value="INCOME">درآمد</TabsTrigger>
                <TabsTrigger value="EXPENSE">هزینه</TabsTrigger>
              </TabsList>
            </Tabs>
            {scope === 'office' && (
              <Select value={memberFilter} onValueChange={setMemberFilter}>
                <SelectTrigger className="w-44 h-8 text-xs"><SelectValue placeholder="عضو" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>همه‌ی دفتر</SelectItem>
                  {members.map((m) => (
                    <SelectItem key={m.membershipId} value={m.membershipId}>
                      {m.fullName} ({roleKeyLabels[m.roleKey]})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <JalaliDatePicker value={fromDate} onChange={setFromDate} placeholder="از تاریخ" className="w-32 h-8 text-xs" />
            <JalaliDatePicker value={toDate} onChange={setToDate} placeholder="تا تاریخ" className="w-32 h-8 text-xs" />
            <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
              <KeenIcon icon="plus" /> ثبت
            </Button>
          </div>
        </CardHeader>
        <CardContent className="kt-scroll-x">
          {transactions.length === 0 && !loading ? (
            <EmptyState art="finance" title="تراکنشی ثبت نشده" description="با دکمه‌ی «ثبت» اولین تراکنش را اضافه کنید." />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>تاریخ</TableHead>
                  <TableHead>شرح</TableHead>
                  <TableHead>دسته</TableHead>
                  <TableHead>موکل</TableHead>
                  {scope === 'office' && <TableHead>عضو</TableHead>}
                  <TableHead>پرونده</TableHead>
                  <TableHead className="text-end">مبلغ</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="whitespace-nowrap text-xs">{toJalali(t.occurredAt)}</TableCell>
                    <TableCell className="text-sm font-medium">{t.description || '—'}</TableCell>
                    <TableCell>
                      {t.category ? <Badge variant="secondary" appearance="light" size="sm">{t.category}</Badge> : '—'}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{t.client?.fullName ?? '—'}</TableCell>
                    {scope === 'office' && (
                      <TableCell className="text-xs text-muted-foreground">{t.membership.user.fullName}</TableCell>
                    )}
                    <TableCell className="text-xs text-muted-foreground">{t.case?.caseNumber ?? '—'}</TableCell>
                    <TableCell className={`text-end whitespace-nowrap text-sm font-medium ${t.type === 'INCOME' ? 'text-[var(--color-success-accent,var(--color-green-600))]' : 'text-destructive'}`}>
                      {t.type === 'INCOME' ? '+' : '−'} {rial(t.amount)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left">
          <SheetHeader><SheetTitle>ثبت تراکنش</SheetTitle></SheetHeader>
          <SheetBody className="space-y-4">
            <div className="space-y-1.5">
              <Label>نوع</Label>
              <Select value={form.type} onValueChange={(v) => setForm((f) => ({ ...f, type: v as TransactionType }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="EXPENSE">هزینه</SelectItem>
                  <SelectItem value="INCOME">درآمد</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>مبلغ (ریال)</Label>
              <Input type="number" min={1} value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} dir="ltr" />
            </div>
            <div className="space-y-1.5">
              <Label>دسته‌بندی (اختیاری)</Label>
              <Select value={form.category || '__NONE__'} onValueChange={(v) => setForm((f) => ({ ...f, category: v === '__NONE__' ? '' : v }))}>
                <SelectTrigger><SelectValue placeholder="انتخاب دسته" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__NONE__">— بدون دسته —</SelectItem>
                  {TRANSACTION_CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>موکل (اختیاری)</Label>
              <Select value={form.clientId || '__NONE__'} onValueChange={(v) => setForm((f) => ({ ...f, clientId: v === '__NONE__' ? '' : v }))}>
                <SelectTrigger><SelectValue placeholder="انتخاب موکل" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__NONE__">— بدون موکل —</SelectItem>
                  {clients.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.fullName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {scope === 'office' && (
              <div className="space-y-1.5">
                <Label>حساب کدام عضو</Label>
                <Select value={form.membershipId} onValueChange={(v) => setForm((f) => ({ ...f, membershipId: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {members.map((m) => (
                      <SelectItem key={m.membershipId} value={m.membershipId}>
                        {m.fullName} ({roleKeyLabels[m.roleKey]})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-1.5">
              <Label>توضیح (اختیاری)</Label>
              <Input value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
            </div>
          </SheetBody>
          <SheetFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>لغو</Button>
            <Button variant="primary" disabled={busy} onClick={submit}>ثبت</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  )
}
