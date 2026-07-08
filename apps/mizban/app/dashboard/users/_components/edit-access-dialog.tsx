// Source: apps/mizban/app/dashboard/users/_components/user-form-dialog.tsx (الگوی فرم نقش/ماژول)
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
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { roleLabels, moduleLabels } from '@/lib/constants/tenant'
import { updateUserSchema, type UpdateUserValues } from '@/lib/validations/user'
import { useUpdateUserAccess } from '@/hooks/use-users'

const assignableRoles = ['ADMIN', 'OPERATOR'] as const
const assignableModules = ['RECEPTION', 'GATE', 'DEPOSIT'] as const

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

interface EditAccessDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: { id: string; fullName: string; role: string; modules: string[] } | null
}

export function EditAccessDialog({ open, onOpenChange, user }: EditAccessDialogProps) {
  const updateMutation = useUpdateUserAccess()

  const { control, handleSubmit, reset, watch, formState: { errors } } = useForm<UpdateUserValues>({
    resolver: zodResolver(updateUserSchema),
    defaultValues: { role: 'OPERATOR', modules: [] },
  })

  const role = watch('role')

  useEffect(() => {
    if (open && user) {
      reset({ role: user.role as UpdateUserValues['role'], modules: user.modules as UpdateUserValues['modules'] })
    }
  }, [open, user, reset])

  async function onSubmit(values: UpdateUserValues) {
    if (!user) return
    await updateMutation.mutateAsync({ id: user.id, ...values })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>ویرایش دسترسی {user?.fullName}</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <form id="edit-access-form" onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="edit-role">نقش <span className="text-destructive">*</span></Label>
              <Controller
                control={control}
                name="role"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="edit-role">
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
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={updateMutation.isPending}>انصراف</Button>
          <Button form="edit-access-form" type="submit" variant="primary" disabled={updateMutation.isPending}>
            {updateMutation.isPending ? 'در حال ذخیره...' : 'ذخیره'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
