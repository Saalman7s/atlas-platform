'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'
import { Card, CardContent, CardHeader, CardTable } from '@atlas/ui'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter } from '@atlas/ui'
import { formatNumber } from '@/lib/utils/format'
import { PersonnelSelector } from '@/app/dashboard/credits/_components/personnel-selector'

interface ShareRow {
  id: string
  personnelId: string
  personnel: { firstName: string; lastName: string; personnelCode: string | null } | null
  quantity: number
  totalValue: string
}

function EditShareDialog({ row, onClose }: { row: ShareRow; onClose: () => void }) {
  const qc = useQueryClient()
  const [quantity, setQuantity] = useState(String(row.quantity))

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/shares/${row.personnelId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity: Number(quantity) }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) throw new Error(data.error || 'خطا در ویرایش سهام')
      return data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['shares'] })
      toast.success('تعداد سهام بروزرسانی شد')
      onClose()
    },
    onError: (e: Error) => toast.error(e.message),
  })

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>ویرایش تعداد سهام — {row.personnel?.firstName} {row.personnel?.lastName}</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <div className="space-y-1.5">
            <Label>تعداد سهام</Label>
            <Input type="number" min={0} value={quantity} onChange={(e) => setQuantity(e.target.value)} dir="ltr" />
          </div>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>انصراف</Button>
          <Button variant="primary" disabled={mutation.isPending} onClick={() => mutation.mutate()}>
            {mutation.isPending ? 'در حال ذخیره...' : 'ذخیره'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function AddShareholderDialog({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient()
  const [personnelId, setPersonnelId] = useState('')
  const [quantity, setQuantity] = useState('1')

  const mutation = useMutation({
    mutationFn: async () => {
      if (!personnelId) throw new Error('پرسنل را انتخاب کنید')
      const res = await fetch(`/api/shares/${personnelId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity: Number(quantity) }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) throw new Error(data.error || 'خطا در تخصیص سهام')
      return data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['shares'] })
      toast.success('سهام تخصیص داده شد')
      onClose()
    },
    onError: (e: Error) => toast.error(e.message),
  })

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>افزودن سهامدار جدید</DialogTitle>
        </DialogHeader>
        <DialogBody className="space-y-4">
          <div className="space-y-1.5">
            <Label>پرسنل</Label>
            <PersonnelSelector value={personnelId} onChange={setPersonnelId} />
          </div>
          <div className="space-y-1.5">
            <Label>تعداد سهام اولیه</Label>
            <Input type="number" min={0} value={quantity} onChange={(e) => setQuantity(e.target.value)} dir="ltr" />
          </div>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>انصراف</Button>
          <Button variant="primary" disabled={mutation.isPending} onClick={() => mutation.mutate()}>
            {mutation.isPending ? 'در حال ذخیره...' : 'تخصیص سهام'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function SharesAdminPage() {
  const [editTarget, setEditTarget] = useState<ShareRow | null>(null)
  const [showAdd, setShowAdd] = useState(false)
  const { data, isLoading } = useQuery<{ success: boolean; data: ShareRow[] }>({
    queryKey: ['shares'],
    queryFn: async () => {
      const res = await fetch('/api/shares')
      if (!res.ok) throw new Error('خطا در دریافت لیست سهامداران')
      return res.json()
    },
  })

  const rows = data?.data ?? []

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>سهامداران</ToolbarTitle>
          </ToolbarHeading>
          <ToolbarActions>
            <Link href="/dashboard/shares/bulk-import">
              <Button variant="secondary" size="sm">
                <KeenIcon icon="file-up" className="me-2 text-sm" />
                ورود دسته‌ای
              </Button>
            </Link>
            <Button variant="primary" size="sm" onClick={() => setShowAdd(true)}>افزودن سهامدار جدید</Button>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <Card>
          <CardHeader><h3 className="font-semibold">لیست سهامداران</h3></CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-48 w-full" />
            ) : rows.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">هنوز سهامداری ثبت نشده است</p>
            ) : (
              <CardTable>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>نام و نام خانوادگی</TableHead>
                      <TableHead className="text-center">کد پرسنلی</TableHead>
                      <TableHead className="text-center">تعداد سهام</TableHead>
                      <TableHead className="text-end">ارزش تقریبی</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell className="font-medium">{row.personnel?.firstName} {row.personnel?.lastName}</TableCell>
                        <TableCell className="text-center">{row.personnel?.personnelCode ?? '—'}</TableCell>
                        <TableCell className="text-center">{row.quantity}</TableCell>
                        <TableCell className="text-end">{formatNumber(Number(row.totalValue))} ریال</TableCell>
                        <TableCell>
                          <Button variant="outline" size="sm" onClick={() => setEditTarget(row)}>ویرایش</Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardTable>
            )}
          </CardContent>
        </Card>
      </Container>
      {editTarget && <EditShareDialog row={editTarget} onClose={() => setEditTarget(null)} />}
      {showAdd && <AddShareholderDialog onClose={() => setShowAdd(false)} />}
    </>
  )
}
