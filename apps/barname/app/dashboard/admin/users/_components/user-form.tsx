'use client'
// Source: apps/etebar/app/dashboard/suppliers/_components/supplier-form.tsx:1-45

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { userCreateSchema, userEditSchema, type UserCreateValues, type UserEditValues, ROLE_LABELS, BRANCH_REQUIRED_ROLES } from './user-schema'
import { Input, Label, Button, KeenIcon, Container, Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Switch } from '@atlas/ui'

type UserInit = { id: string; name: string; phone: string; role: string; branchId: string | null; isLocked: boolean }

function useBranches() {
  const { data } = useQuery({
    queryKey: ['admin-branches-all'],
    queryFn: () => fetch('/api/admin/branches?limit=200').then(r => r.json()),
  })
  return (data?.data ?? []) as { id: string; name: string; city: { name: string } }[]
}

function FormShell({ title, onBack, children }: { title: string; onBack: () => void; children: React.ReactNode }) {
  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading><ToolbarTitle>{title}</ToolbarTitle></ToolbarHeading>
          <ToolbarActions>
            <Button variant="ghost" size="sm" type="button" onClick={onBack}>
              <KeenIcon icon="arrow-right" className="me-1.5" />بازگشت
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>{children}</Container>
    </>
  )
}

function BranchSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const branches = useBranches()
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger><SelectValue placeholder="انتخاب شعبه..." /></SelectTrigger>
      <SelectContent>
        {branches.map(b => <SelectItem key={b.id} value={b.id}>{b.name} — {b.city.name}</SelectItem>)}
      </SelectContent>
    </Select>
  )
}

function CreateUserForm() {
  const qc = useQueryClient()
  const router = useRouter()

  const { register, handleSubmit, setValue, watch, formState: { errors, isSubmitting } } = useForm<UserCreateValues>({
    resolver: zodResolver(userCreateSchema),
    defaultValues: { name: '', phone: '', password: '', role: 'ISSUER', branchId: null },
  })

  const watchedRole = watch('role')
  const needsBranch = BRANCH_REQUIRED_ROLES.includes(watchedRole)

  const mutation = useMutation({
    mutationFn: async (values: UserCreateValues) => {
      const res = await fetch('/api/admin/users', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(values) })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'خطا')
      return json
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-users'] }); toast.success('کاربر افزوده شد'); router.push('/dashboard/admin/users') },
    onError: (err: Error) => toast.error(err.message),
  })

  return (
    <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="space-y-5 max-w-md">
      <div className="bg-card rounded-xl border border-border p-5 space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="name">نام کامل</Label>
          <Input id="name" {...register('name')} placeholder="نام و نام خانوادگی" />
          {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="phone">شماره موبایل</Label>
          <Input id="phone" {...register('phone')} dir="ltr" className="text-left" placeholder="09xxxxxxxxx" inputMode="numeric" maxLength={11} />
          {errors.phone && <p className="text-xs text-destructive">{errors.phone.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password">رمز عبور</Label>
          <Input id="password" type="password" {...register('password')} placeholder="حداقل ۶ کاراکتر" />
          {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label>نقش</Label>
          <Select value={watchedRole} onValueChange={(v) => setValue('role', v as UserCreateValues['role'])}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{Object.entries(ROLE_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        {needsBranch && (
          <div className="space-y-1.5">
            <Label>شعبه <span className="text-destructive">*</span></Label>
            <BranchSelect value={watch('branchId') ?? ''} onChange={(v) => setValue('branchId', v)} />
            {errors.branchId && <p className="text-xs text-destructive">{errors.branchId.message}</p>}
          </div>
        )}
      </div>
      <Button type="submit" disabled={isSubmitting || mutation.isPending}>
        {isSubmitting || mutation.isPending ? 'در حال ذخیره...' : 'افزودن کاربر'}
      </Button>
    </form>
  )
}

function EditUserForm({ initialData }: { initialData: UserInit }) {
  const qc = useQueryClient()
  const router = useRouter()

  const { register, handleSubmit, setValue, watch, formState: { errors, isSubmitting } } = useForm<UserEditValues>({
    resolver: zodResolver(userEditSchema),
    defaultValues: {
      name: initialData.name,
      role: initialData.role as UserEditValues['role'],
      branchId: initialData.branchId,
      password: '',
      isLocked: initialData.isLocked,
    },
  })

  const watchedRole = watch('role')
  const needsBranch = BRANCH_REQUIRED_ROLES.includes(watchedRole)

  const mutation = useMutation({
    mutationFn: async (values: UserEditValues) => {
      const payload = { ...values, password: values.password || undefined }
      const res = await fetch(`/api/admin/users/${initialData.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'خطا')
      return json
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-users'] }); toast.success('کاربر ویرایش شد'); router.push('/dashboard/admin/users') },
    onError: (err: Error) => toast.error(err.message),
  })

  return (
    <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="space-y-5 max-w-md">
      <div className="bg-card rounded-xl border border-border p-5 space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="edit-name">نام کامل</Label>
          <Input id="edit-name" {...register('name')} />
          {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="new-password">رمز عبور جدید (اختیاری)</Label>
          <Input id="new-password" type="password" {...register('password')} placeholder="خالی = بدون تغییر" />
        </div>
        <div className="space-y-1.5">
          <Label>نقش</Label>
          <Select value={watchedRole} onValueChange={(v) => setValue('role', v as UserEditValues['role'])}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{Object.entries(ROLE_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        {needsBranch && (
          <div className="space-y-1.5">
            <Label>شعبه <span className="text-destructive">*</span></Label>
            <BranchSelect value={watch('branchId') ?? ''} onChange={(v) => setValue('branchId', v)} />
          </div>
        )}
        <div className="flex items-center justify-between pt-1">
          <div>
            <Label htmlFor="isLocked">قفل حساب</Label>
            <p className="text-xs text-muted-foreground">کاربر قفل‌شده نمی‌تواند وارد سامانه شود</p>
          </div>
          <Switch
            id="isLocked"
            checked={watch('isLocked')}
            onCheckedChange={(v) => setValue('isLocked', v)}
          />
        </div>
      </div>
      <Button type="submit" disabled={isSubmitting || mutation.isPending}>
        {isSubmitting || mutation.isPending ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
      </Button>
    </form>
  )
}

export function UserForm({ initialData }: { initialData?: UserInit }) {
  const router = useRouter()
  const isEdit = !!initialData?.id

  return (
    <FormShell title={isEdit ? 'ویرایش کاربر' : 'افزودن کاربر'} onBack={() => router.push('/dashboard/admin/users')}>
      {isEdit ? <EditUserForm initialData={initialData!} /> : <CreateUserForm />}
    </FormShell>
  )
}
