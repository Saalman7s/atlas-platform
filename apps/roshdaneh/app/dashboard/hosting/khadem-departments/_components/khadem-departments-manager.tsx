// Source: apps/mizban/app/dashboard/settings/_components/survey-topics-manager.tsx (الگوی درخت + دیالوگ)
'use client'

import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Card, CardContent, CardHeader, CardHeading, CardTitle } from '@atlas/ui'
import { Switch, SwitchWrapper } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { Badge } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter,
} from '@atlas/ui'
import {
  useKhademDepartmentsTree,
  useCreateKhademDepartment,
  useUpdateKhademDepartment,
  useToggleDepartmentActive,
  useSetDepartmentSupervisor,
  useSupervisorCandidates,
} from '@/bonyad/hooks/use-khadem-departments'
import type { KhademDepartmentNode } from '@/bonyad/lib/hosting/services/khadem-department-service'

type DepartmentFormValues = { name: string }

function DepartmentEditDialog({
  open,
  onOpenChange,
  departmentId,
  parentId,
  defaultValues,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  departmentId?: string
  parentId?: string | null
  defaultValues: DepartmentFormValues
}) {
  const { register, handleSubmit, reset } = useForm<DepartmentFormValues>({ defaultValues })
  const createMutation = useCreateKhademDepartment()
  const updateMutation = useUpdateKhademDepartment(departmentId ?? '')

  useEffect(() => { if (open) reset(defaultValues) }, [open, defaultValues, reset])

  async function onSubmit(values: DepartmentFormValues) {
    if (departmentId) {
      await updateMutation.mutateAsync(values)
    } else {
      await createMutation.mutateAsync({ name: values.name, parentId: parentId ?? null })
    }
    onOpenChange(false)
  }

  const pending = createMutation.isPending || updateMutation.isPending

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{departmentId ? 'ویرایش بخش' : parentId ? 'افزودن زیربخش' : 'افزودن بخش'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogBody className="space-y-4">
            <div className="space-y-1.5">
              <Label>نام</Label>
              <Input {...register('name', { required: true })} placeholder="مثال: نظافت" />
            </div>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>لغو</Button>
            <Button type="submit" variant="primary" disabled={pending}>{pending ? 'در حال ذخیره...' : 'ذخیره'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function SupervisorDialog({
  open,
  onOpenChange,
  department,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  department: KhademDepartmentNode | null
}) {
  const { data, isLoading } = useSupervisorCandidates(open ? department?.id ?? null : null)
  const setSupervisorMutation = useSetDepartmentSupervisor(department?.id ?? '')
  const candidates: { id: string; firstName: string; lastName: string }[] = data?.data ?? []

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>تعیین سرپرست — {department?.name}</DialogTitle>
        </DialogHeader>
        <DialogBody className="space-y-4">
          {isLoading ? (
            <Skeleton className="h-10 w-full" />
          ) : (
            <Select
              value={department?.supervisor?.id ?? 'NONE'}
              onValueChange={async (v) => {
                await setSupervisorMutation.mutateAsync(v === 'NONE' ? null : v)
                onOpenChange(false)
              }}
            >
              <SelectTrigger><SelectValue placeholder="انتخاب خادم" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="NONE">بدون سرپرست</SelectItem>
                {candidates.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.firstName} {c.lastName}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          {candidates.length === 0 && !isLoading && (
            <p className="text-xs text-muted-foreground">
              ابتدا از صفحه‌ی «خادمان» حداقل یک خادم برای این دوره ثبت کنید.
            </p>
          )}
        </DialogBody>
      </DialogContent>
    </Dialog>
  )
}

function DepartmentRow({
  node,
  depth,
  onAddChild,
  onEdit,
  onToggleActive,
  onSetSupervisor,
}: {
  node: KhademDepartmentNode
  depth: number
  onAddChild: (parentId: string) => void
  onEdit: (node: KhademDepartmentNode) => void
  onToggleActive: (node: KhademDepartmentNode) => void
  onSetSupervisor: (node: KhademDepartmentNode) => void
}) {
  return (
    <div>
      <div className="flex items-center justify-between py-2 border-b border-border" style={{ paddingInlineStart: depth * 20 }}>
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">{node.name}</span>
          {!node.active && <Badge variant="outline">غیرفعال</Badge>}
          {depth === 0 && (
            <span className="text-xs text-muted-foreground">
              {node.supervisor ? `سرپرست: ${node.supervisor.firstName} ${node.supervisor.lastName}` : 'بدون سرپرست'}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          {depth === 0 && (
            <>
              <Button type="button" variant="ghost" size="sm" onClick={() => onSetSupervisor(node)}>
                <KeenIcon icon="user" className="text-xs me-1" />
                سرپرست
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => onAddChild(node.id)}>
                <KeenIcon icon="plus" className="text-xs" />
              </Button>
            </>
          )}
          <Button type="button" variant="ghost" size="sm" onClick={() => onEdit(node)}>
            <KeenIcon icon="pencil" className="text-xs" />
          </Button>
          <SwitchWrapper>
            <Switch checked={node.active} onCheckedChange={() => onToggleActive(node)} />
          </SwitchWrapper>
        </div>
      </div>
      {node.children.map((child) => (
        <DepartmentRow
          key={child.id}
          node={child}
          depth={depth + 1}
          onAddChild={onAddChild}
          onEdit={onEdit}
          onToggleActive={onToggleActive}
          onSetSupervisor={onSetSupervisor}
        />
      ))}
    </div>
  )
}

export function KhademDepartmentsManager() {
  const { data, isLoading } = useKhademDepartmentsTree()
  const tree: KhademDepartmentNode[] = data?.data ?? []

  const [dialogState, setDialogState] = useState<{ open: boolean; department?: KhademDepartmentNode; parentId?: string | null }>({ open: false })
  const [supervisorTarget, setSupervisorTarget] = useState<KhademDepartmentNode | null>(null)

  const toggleActiveMutation = useToggleDepartmentActive()

  function handleToggleActive(node: KhademDepartmentNode) {
    toggleActiveMutation.mutate({ id: node.id, active: !node.active })
  }

  if (isLoading) return <Skeleton className="h-96 w-full" />

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardHeading>
            <CardTitle>بخش‌ها</CardTitle>
          </CardHeading>
          <Button type="button" variant="outline" size="sm" onClick={() => setDialogState({ open: true, parentId: null })}>
            <KeenIcon icon="plus" className="me-1 text-xs" />
            افزودن بخش
          </Button>
        </CardHeader>
        <CardContent>
          {tree.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4">بخشی ثبت نشده است.</p>
          ) : (
            tree.map((node) => (
              <DepartmentRow
                key={node.id}
                node={node}
                depth={0}
                onAddChild={(parentId) => setDialogState({ open: true, parentId })}
                onEdit={(department) => setDialogState({ open: true, department })}
                onToggleActive={handleToggleActive}
                onSetSupervisor={setSupervisorTarget}
              />
            ))
          )}
        </CardContent>
      </Card>

      <DepartmentEditDialog
        open={dialogState.open}
        onOpenChange={(open) => setDialogState((s) => ({ ...s, open }))}
        departmentId={dialogState.department?.id}
        parentId={dialogState.parentId}
        defaultValues={{ name: dialogState.department?.name ?? '' }}
      />

      <SupervisorDialog
        open={!!supervisorTarget}
        onOpenChange={(open) => { if (!open) setSupervisorTarget(null) }}
        department={supervisorTarget}
      />
    </div>
  )
}
