'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toJalali } from '@atlas/persian-date'
import { useExpense, useChangeExpenseStatus } from '@/hooks/use-expenses'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar'
import { Card, CardHeader, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { Skeleton } from '@/components/ui/skeleton'
import { formatNumber } from '@/lib/utils/format'
import { ExpenseStatusBadge, ExpenseCategoryBadge } from './expense-status-badge'
import { EXPENSE_STATUS_TRANSITIONS } from '@/lib/constants/expense'

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-1 py-3 border-b border-border last:border-0">
      <span className="text-sm text-muted-foreground sm:w-44 shrink-0">{label}</span>
      <span className="text-sm font-medium">{value ?? '—'}</span>
    </div>
  )
}

export function ExpenseDetail({ id }: { id: string }) {
  const router = useRouter()
  const { data, isLoading } = useExpense(id)
  const changeStatus = useChangeExpenseStatus()
  const [isChangingStatus, setIsChangingStatus] = useState(false)
  const expense = data?.data

  const handleStatusChange = async (newStatus: string) => {
    setIsChangingStatus(true)
    try {
      await changeStatus.mutateAsync({ id, status: newStatus })
      router.refresh()
    } finally {
      setIsChangingStatus(false)
    }
  }

  if (isLoading) {
    return (
      <>
        <Container><Skeleton className="h-16 w-full" /></Container>
        <Container><Skeleton className="h-64 w-full rounded-xl" /></Container>
      </>
    )
  }
  if (!expense) {
    return (
      <Container>
        <div className="card p-12 text-center text-muted-foreground">
          <KeenIcon icon="receipt-square" className="text-4xl mb-3 mx-auto block" />
          <p>هزینه یافت نشد</p>
        </div>
      </Container>
    )
  }

  const availableTransitions = EXPENSE_STATUS_TRANSITIONS[expense.status] ?? []
  const canApprove = availableTransitions.includes('APPROVED')
  const canReject = availableTransitions.includes('REJECTED')
  const canMarkPaid = availableTransitions.includes('PAID')

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>{expense.title}</ToolbarTitle>
            <p className="text-sm text-muted-foreground">{expense.receiptNumber ? `شماره رسید: ${expense.receiptNumber}` : 'بدون رسید'}</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Link href="/dashboard/expenses">
              <Button variant="outline" size="sm"><KeenIcon icon="arrow-right" className="me-1.5" />بازگشت</Button>
            </Link>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <Card>
          <CardHeader><h3 className="font-semibold">اطلاعات هزینه</h3></CardHeader>
          <CardContent>
            <Row label="عنوان" value={expense.title} />
            <Row label="مبلغ" value={`${formatNumber(Number(expense.amount))} ریال`} />
            <Row label="دسته‌بندی" value={<ExpenseCategoryBadge category={expense.category} />} />
            <Row label="وضعیت" value={<ExpenseStatusBadge status={expense.status} />} />
            <Row label="تاریخ هزینه" value={expense.expenseDate ? toJalali(expense.expenseDate) : '—'} />
            <Row label="تأمین‌کننده" value={expense.supplier?.name} />
            <Row label="قرارداد" value={expense.contract?.title} />
            <Row label="بانک محل پرداخت" value={expense.bankName} />
            <Row label="شماره حساب" value={expense.bankAccount} />
            <Row label="توضیحات" value={expense.description} />
          </CardContent>
        </Card>

        {/* دکمه‌های تغییر وضعیت */}
        {availableTransitions.length > 0 && (
          <Card className="mt-5">
            <CardHeader><h3 className="font-semibold">اقدامات</h3></CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-3">
                {canApprove && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleStatusChange('APPROVED')}
                    disabled={isChangingStatus}
                  >
                    <KeenIcon icon="check-circle" className="me-1.5" />
                    تأیید هزینه
                  </Button>
                )}
                {canReject && (
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => handleStatusChange('REJECTED')}
                    disabled={isChangingStatus}
                  >
                    <KeenIcon icon="cross-circle" className="me-1.5" />
                    رد هزینه
                  </Button>
                )}
                {canMarkPaid && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleStatusChange('PAID')}
                    disabled={isChangingStatus}
                  >
                    <KeenIcon icon="dollar" className="me-1.5" />
                    علامت‌گذاری به عنوان پرداخت‌شده
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </Container>
    </>
  )
}
