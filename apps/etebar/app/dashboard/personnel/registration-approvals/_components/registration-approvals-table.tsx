'use client'
// Source: apps/etebar/app/dashboard/personnel/_components/personnel-table.tsx — الگوی @tanstack/react-table

import { useMemo, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  type ColumnDef,
} from '@tanstack/react-table'
import { toast } from 'sonner'
import { toJalaliDateTime } from '@atlas/persian-date'
import { Button } from '@atlas/ui'
import { Card } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { Badge } from '@atlas/ui'
import { RejectDialog } from './reject-dialog'

interface RegistrationApprovalRow {
  id: string
  firstName: string
  lastName: string
  registryFirstName: string | null
  registryLastName: string | null
  nationalCode: string | null
  mobile: string | null
  birthDate: string | null
  registrationRequestedAt: string | null
  identityVerifiedAt: string | null
}

async function fetchApprovals(): Promise<RegistrationApprovalRow[]> {
  const res = await fetch('/api/personnel/registration-approvals')
  if (!res.ok) {
    const json = await res.json().catch(() => ({}))
    throw new Error(json.error ?? 'خطا در دریافت صف تأیید ثبت‌نام')
  }
  const json = await res.json()
  return json.data ?? []
}

async function patchApproval(id: string, action: 'APPROVE' | 'REJECT', note?: string) {
  const res = await fetch(`/api/personnel/registration-approvals/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, note }),
  })
  const json = await res.json()
  if (!res.ok) throw new Error(json.error ?? 'خطا در بروزرسانی وضعیت')
  return json
}

export function RegistrationApprovalsTable() {
  const queryClient = useQueryClient()
  const [rejectTarget, setRejectTarget] = useState<{ id: string; name: string } | null>(null)

  const { data: items = [], isLoading, isError } = useQuery({
    queryKey: ['registration-approvals'],
    queryFn: fetchApprovals,
  })

  const { mutateAsync: approve, isPending: isApproving } = useMutation({
    mutationFn: (id: string) => patchApproval(id, 'APPROVE'),
    onSuccess: () => {
      toast.success('ثبت‌نام تأیید شد')
      void queryClient.invalidateQueries({ queryKey: ['registration-approvals'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const { mutateAsync: reject, isPending: isRejecting } = useMutation({
    mutationFn: ({ id, note }: { id: string; note: string }) => patchApproval(id, 'REJECT', note),
    onSuccess: () => {
      toast.success('ثبت‌نام رد شد')
      setRejectTarget(null)
      void queryClient.invalidateQueries({ queryKey: ['registration-approvals'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const columns = useMemo<ColumnDef<RegistrationApprovalRow>[]>(() => [
    {
      id: 'name',
      header: 'نام (نرمال‌شده)',
      cell: ({ row }) => (
        <span>{row.original.firstName} {row.original.lastName}</span>
      ),
    },
    {
      id: 'registryName',
      header: 'نام ثبت احوال',
      cell: ({ row }) => {
        const fn = row.original.registryFirstName
        const ln = row.original.registryLastName
        if (!fn && !ln) return <span className="text-muted-foreground">—</span>
        return (
          <span dir="rtl">
            {fn} {ln}
          </span>
        )
      },
    },
    {
      id: 'nationalCode',
      header: 'کد ملی',
      cell: ({ row }) => (
        <span dir="ltr" className="font-mono text-sm">
          {row.original.nationalCode ?? '—'}
        </span>
      ),
    },
    {
      id: 'mobile',
      header: 'موبایل',
      cell: ({ row }) => (
        <span dir="ltr" className="font-mono text-sm">
          {row.original.mobile ?? '—'}
        </span>
      ),
    },
    {
      id: 'identityStatus',
      header: 'احراز هویت',
      cell: ({ row }) =>
        row.original.identityVerifiedAt ? (
          <Badge variant="success">تأییدشده</Badge>
        ) : (
          <Badge variant="secondary">انجام‌نشده</Badge>
        ),
    },
    {
      id: 'requestedAt',
      header: 'تاریخ درخواست',
      cell: ({ row }) => {
        const dt = row.original.registrationRequestedAt
        if (!dt) return <span className="text-muted-foreground">—</span>
        return <span>{toJalaliDateTime(new Date(dt))}</span>
      },
    },
    {
      id: 'actions',
      header: 'عملیات',
      cell: ({ row }) => {
        const { id, firstName, lastName } = row.original
        const name = `${firstName} ${lastName}`
        const busy = isApproving || isRejecting
        return (
          <div className="flex gap-2">
            <Button
              variant="primary"
              size="sm"
              disabled={busy}
              onClick={() => void approve(id)}
            >
              تأیید
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={busy}
              onClick={() => setRejectTarget({ id, name })}
            >
              رد
            </Button>
          </div>
        )
      },
    },
  ], [approve, isApproving, isRejecting])

  const table = useReactTable({
    data: items,
    columns,
    getCoreRowModel: getCoreRowModel(),
  })

  if (isLoading) {
    return (
      <Card className="space-y-3 p-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </Card>
    )
  }

  if (isError) {
    return (
      <Card className="p-5 text-center text-destructive">
        خطا در بارگذاری صف تأیید ثبت‌نام
      </Card>
    )
  }

  return (
    <>
      <Card>
        {items.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            هیچ ثبت‌نامی در انتظار تأیید نیست
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                {table.getHeaderGroups().map((hg) => (
                  <tr key={hg.id} className="border-b border-border">
                    {hg.headers.map((header) => (
                      <th
                        key={header.id}
                        className="px-4 py-3 text-start text-xs font-medium text-muted-foreground uppercase"
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {table.getRowModel().rows.map((row) => (
                  <tr key={row.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-3">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {rejectTarget && (
        <RejectDialog
          id={rejectTarget.id}
          name={rejectTarget.name}
          onClose={() => setRejectTarget(null)}
          onConfirm={(id, note) => reject({ id, note })}
          isPending={isRejecting}
        />
      )}
    </>
  )
}
