'use client'
// Source: vendor/metronic/metronic-tailwind-react-concepts/app/store-inventory/components/product-form-sheet.tsx

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  Button,
  Label,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  ScrollArea,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@atlas/ui'
import { JalaliDatePicker } from '@atlas/persian-date'
import { IRANIAN_PROVINCES } from '@/lib/constants'

const contractSchema = z.object({
  name: z.string().min(1, 'نام پیمان الزامی است'),
  contractNumber: z.string().optional().nullable(),
  province: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  startDate: z.string().min(1, 'تاریخ شروع الزامی است'),
  endDate: z.string().optional().nullable(),
  managerUserId: z.string().optional().nullable(),
})

type ContractFormValues = z.infer<typeof contractSchema>

interface ContractFormSheetProps {
  mode: 'new' | 'edit'
  open: boolean
  onOpenChange: (open: boolean) => void
  contractId?: string
}

export function ContractFormSheet({
  mode,
  open,
  onOpenChange,
  contractId,
}: ContractFormSheetProps) {
  const router = useRouter()
  const isNewMode = mode === 'new'
  const isEditMode = mode === 'edit'

  const form = useForm<ContractFormValues>({
    resolver: zodResolver(contractSchema),
    defaultValues: {
      name: '',
      contractNumber: null,
      province: null,
      city: '',
      startDate: '',
      endDate: null,
      managerUserId: null,
    },
  })

  // Fetch contract data for edit mode
  const { data: contractData } = useQuery({
    queryKey: ['payroll-contract', contractId],
    queryFn: () => fetch(`/api/payroll-contracts/${contractId}`).then((r) => r.json()),
    enabled: isEditMode && !!contractId,
  })

  // Fetch users list for manager selection
  const { data: usersData } = useQuery({
    queryKey: ['users-list'],
    queryFn: () => fetch('/api/users?role=ADMIN').then((r) => r.json()),
  })

  const users = usersData?.data || []

  // Pre-fill form in edit mode
  useEffect(() => {
    if (isEditMode && contractData?.data) {
      const contract = contractData.data
      form.reset({
        name: contract.name,
        contractNumber: contract.contractNumber || null,
        province: contract.province || null,
        city: contract.city,
        startDate: contract.startDate ? new Date(contract.startDate).toISOString().split('T')[0] : '',
        endDate: contract.endDate ? new Date(contract.endDate).toISOString().split('T')[0] : null,
        managerUserId: contract.managerUserId || null,
      })
    }
  }, [contractData, isEditMode, form])

  const onSubmit = async (data: ContractFormValues) => {
    try {
      const url = isNewMode
        ? '/api/payroll-contracts'
        : `/api/payroll-contracts/${contractId}`
      const method = isNewMode ? 'POST' : 'PATCH'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: data.name,
          contractNumber: data.contractNumber || null,
          province: data.province || null,
          city: data.city,
          startDate: data.startDate,
          endDate: data.endDate || null,
          managerUserId: data.managerUserId || null,
        }),
      })

      const result = await res.json()

      if (!res.ok) {
        toast.error(result.error || 'خطا در ذخیره پیمان')
        return
      }

      toast.success(isNewMode ? 'پیمان با موفقیت ایجاد شد' : 'پیمان با موفقیت ویرایش شد')
      onOpenChange(false)
      router.refresh()
    } catch (error) {
      toast.error('خطا در ارتباط با سرور')
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="gap-0 lg:w-[720px] sm:max-w-none inset-5 border start-auto h-auto rounded-lg p-0 [&_[data-slot=sheet-close]]:top-4.5 [&_[data-slot=sheet-close]]:end-5">
        <SheetHeader className="border-b py-3.5 px-5 border-border">
          <SheetTitle className="font-medium">
            {isNewMode ? 'ایجاد پیمان جدید' : 'ویرایش پیمان'}
          </SheetTitle>
        </SheetHeader>

        <form onSubmit={form.handleSubmit(onSubmit)}>
          <SheetBody className="p-0 grow">
            <div className="flex justify-end gap-2 flex-wrap border-b border-border p-5">
              <div className="flex items-center gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  className="text-dark"
                  onClick={() => onOpenChange(false)}
                >
                  انصراف
                </Button>
                <Button type="submit" variant="primary" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting
                    ? 'در حال ذخیره...'
                    : isNewMode
                    ? 'ایجاد پیمان'
                    : 'ذخیره تغییرات'}
                </Button>
              </div>
            </div>

            <ScrollArea
              className="flex flex-col h-[calc(100dvh-15.2rem)] mx-1.5"
              viewportClassName="[&>div]:h-full [&>div>div]:h-full"
            >
              <div className="px-3.5 py-5 space-y-5">
                {/* Basic Info Card */}
                <Card className="rounded-md">
                  <CardHeader className="min-h-[38px] bg-accent/50">
                    <CardTitle className="text-2sm">اطلاعات پایه</CardTitle>
                  </CardHeader>
                  <CardContent className="p-5 space-y-5">
                   {/* Contract Name */}
                    <div className="flex flex-col gap-2.5">
                      <Label htmlFor="name" className="text-xs leading-3">
                        نام پیمان <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="name"
                        placeholder="مثال: پیمان گاز شهر تهران"
                        {...form.register('name')}
                      />
                      {form.formState.errors.name && (
                        <p className="text-xs text-destructive">
                          {form.formState.errors.name.message}
                        </p>
                      )}
                    </div>

                    {/* Contract Number */}
                    <div className="flex flex-col gap-2.5">
                      <Label htmlFor="contractNumber" className="text-xs leading-3">
                        شماره پیمان (اختیاری)
                      </Label>
                      <Input
                        id="contractNumber"
                        placeholder="مثال: 106355"
                        {...form.register('contractNumber')}
                      />
                    </div>

                    {/* Province */}
                    <div className="flex flex-col gap-2.5">
                      <Label className="text-xs leading-3">استان (اختیاری)</Label>
                      <Select
                        value={form.watch('province') || undefined}
                        onValueChange={(value) => form.setValue('province', value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="انتخاب استان" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">بدون استان</SelectItem>
                          {IRANIAN_PROVINCES.map((province) => (
                            <SelectItem key={province} value={province}>
                              {province}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* City */}
                    <div className="flex flex-col gap-2.5">
                      <Label htmlFor="city" className="text-xs leading-3">
                        شهر (اختیاری)
                      </Label>
                      <Input
                        id="city"
                        placeholder="مثال: تهران"
                        {...form.register('city')}
                      />
                    </div>

                    {/* Start Date */}
                    <div className="flex flex-col gap-2.5">
                      <Label className="text-xs leading-3">
                        تاریخ شروع <span className="text-destructive">*</span>
                      </Label>
                      <JalaliDatePicker
                        value={form.watch('startDate')}
                        onChange={(date) => form.setValue('startDate', date)}
                      />
                      {form.formState.errors.startDate && (
                        <p className="text-xs text-destructive">
                          {form.formState.errors.startDate.message}
                        </p>
                      )}
                    </div>

                    {/* End Date */}
                    <div className="flex flex-col gap-2.5">
                      <Label className="text-xs leading-3">تاریخ پایان (اختیاری)</Label>
                      <JalaliDatePicker
                        value={form.watch('endDate') || undefined}
                        onChange={(date) => form.setValue('endDate', date)}
                      />
                    </div>

                    {/* Manager Selection */}
                    <div className="flex flex-col gap-2.5">
                      <Label className="text-xs leading-3">مدیر مالی (اختیاری)</Label>
                      <Select
                        value={form.watch('managerUserId') || undefined}
                        onValueChange={(value) => form.setValue('managerUserId', value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="انتخاب مدیر مالی" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">بدون مدیر</SelectItem>
                          {users.map((user: any) => (
                            <SelectItem key={user.id} value={user.id}>
                              {user.name} ({user.email})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </ScrollArea>
          </SheetBody>
        </form>
      </SheetContent>
    </Sheet>
  )
}
