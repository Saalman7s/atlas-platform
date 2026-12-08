// Source: apps/etebar/app/dashboard/users/_components/users-table.tsx (فرم ایجاد کاربر در Dialog)
'use client'

import { useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogBody,
  DialogFooter,
} from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Checkbox } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { roleLabels, moduleLabels } from '@/bonyad/lib/hosting/constants/tenant'
import { createUserSchema, type CreateUserValues } from '@/bonyad/lib/hosting/validations/user'
import { useCreateUser } from '@/bonyad/hooks/use-users'

const assignableRoles = ['ADMIN', 'OPERATOR'] as const
const assignableModules = ['RECEPTION', 'GATE', 'DEPOSIT'] as const

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

export function UserFormDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const createMutation = useCreateUser()

  const { register, control, handleSubmit, reset, watch, formState: { errors } } = useForm<CreateUserValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: { fullName: '', username: '', password: '', role: 'OPERATOR', modules: [] },
  })

  const role = watch('role')

  useEffect(() => {
    if (open) reset({ fullName: '', username: '', password: '', role: 'OPERATOR', modules: [] })
  }, [open, reset])

  async function onSubmit(values: CreateUserValues) {
    await createMutation.mutateAsync(values)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>کاربر جدید</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <form id="user-form" onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="fullName">نام و نام‌خانوادگی <span className="text-destructive">*</span></Label>
              <Input id="fullName" {...register('fullName')} placeholder="مثال: علی محمدی" />
              <FieldError message={errors.fullName?.message} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="username">شمارهٔ موبایل یا ایمیل <span className="text-destructive">*</span></Label>
              <Input id="username" {...register('username')} placeholder="مثال: ۰۹۱۲۱۲۳۴۵۶۷" />
              <FieldError message={errors.username?.message} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">رمز اولیه (فقط برای حساب جدید)</Label>
              <Input id="password" type="password" {...register('password')} placeholder="حداقل ۶ کاراکتر" />
              <FieldError message={errors.password?.message} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="role">نقش <span className="text-destructive">*</span></Label>
              <Controller
                control={control}
                name="role"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="role">
                      <SelectValue placeholder="انتخاب کنید" />
                    </SelectTrigger>
                    <SelectContent>
                      {assignableRoles.map((role) => (
                        <SelectItem key={role} value={role}>{roleLabels[role]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <FieldError message={errors.role?.message} />
            </div>
            {role === 'OPERATOR' && (
              <div className="space-y-1.5">
                <Label>ماژول‌های قابل‌دسترسی <span className="text-destructive">*</span></Label>
                <Controller
                  control={control}
                  name="modules"
                  render={({ field }) => (
                    <div className="flex flex-col gap-2.5">
                      {assignableModules.map((module) => (
                        <label key={module} className="flex items-center gap-2.5 text-sm">
                          <Checkbox
                            checked={field.value?.includes(module)}
                            onCheckedChange={(checked) => {
                              const next = checked
                                ? [...(field.value ?? []), module]
                                : (field.value ?? []).filter((m) => m !== module)
                              field.onChange(next)
                            }}
                          />
                          {moduleLabels[module]}
                        </label>
                      ))}
                    </div>
                  )}
                />
                <FieldError message={errors.modules?.message} />
              </div>
            )}
          </form>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={createMutation.isPending}>انصراف</Button>
          <Button form="user-form" type="submit" variant="primary" disabled={createMutation.isPending}>
            {createMutation.isPending ? 'در حال ذخیره...' : 'ثبت کاربر'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
