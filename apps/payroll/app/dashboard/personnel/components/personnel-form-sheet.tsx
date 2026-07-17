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
  Alert,
  AlertIcon,
  AlertDescription,
  KeenIcon,
} from '@atlas/ui'
import { JalaliDatePicker } from '@atlas/persian-date'

const personnelSchema = z.object({
  firstName: z.string().min(1, 'نام الزامی است'),
  lastName: z.string().min(1, 'نام خانوادگی الزامی است'),
  nationalCode: z.string().length(10, 'کد ملی باید 10 رقم باشد').regex(/^\d+$/, 'کد ملی فقط شامل اعداد است'),
  mobile: z.string()
    .regex(/^09\d{9}$/, 'شماره موبایل باید با 09 شروع شود و 11 رقم باشد')
    .optional()
    .or(z.literal('')),
  personnelCode: z.string().min(1, 'کد پرسنلی الزامی است'),
  contractId: z.string().min(1, 'انتخاب پیمان الزامی است'),
  joinDate: z.string().optional().or(z.literal('')),
  leaveDate: z.string().optional().nullable(),
})

type PersonnelFormValues = z.infer<typeof personnelSchema>

interface PersonnelFormSheetProps {
  mode: 'new' | 'edit'
  open: boolean
  onOpenChange: (open: boolean) => void
  personnelId?: string
}

export function PersonnelFormSheet({
  mode,
  open,
  onOpenChange,
  personnelId,
}: PersonnelFormSheetProps) {
  const router = useRouter()
  const isNewMode = mode === 'new'
  const isEditMode = mode === 'edit'

  const form = useForm<PersonnelFormValues>({
    resolver: zodResolver(personnelSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      nationalCode: '',
      mobile: '',
      personnelCode: '',
      contractId: '',
      joinDate: '',
      leaveDate: null,
    },
  })

  // Fetch personnel data for edit mode
  const { data: personnelData } = useQuery({
    queryKey: ['payroll-personnel', personnelId],
    queryFn: () => fetch(`/api/payroll-personnel/${personnelId}`).then((r) => r.json()),
    enabled: isEditMode && !!personnelId,
  })

  // Fetch contracts list
  const { data: contractsData } = useQuery({
    queryKey: ['payroll-contracts-list'],
    queryFn: () => fetch('/api/payroll-contracts').then((r) => r.json()),
  })

  const contracts = contractsData?.data || []

  // Pre-fill form in edit mode
  useEffect(() => {
    if (isEditMode && personnelData?.data) {
      const personnel = personnelData.data
      form.reset({
        firstName: personnel.firstName,
        lastName: personnel.lastName,
        nationalCode: personnel.nationalCode,
        mobile: personnel.mobile,
        personnelCode: personnel.personnelCode,
        contractId: personnel.contractId,
        joinDate: personnel.joinDate,
        leaveDate: personnel.leaveDate || null,
      })
    }
  }, [personnelData, isEditMode, form])

  const onSubmit = async (data: PersonnelFormValues) => {
    try {
      const url = isNewMode
        ? '/api/payroll-personnel'
        : `/api/payroll-personnel/${personnelId}`
      const method = isNewMode ? 'POST' : 'PATCH'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: data.firstName,
          lastName: data.lastName,
          nationalCode: data.nationalCode,
          mobile: data.mobile,
          personnelCode: data.personnelCode,
          contractId: data.contractId,
          joinDate: data.joinDate,
          leaveDate: data.leaveDate || null,
        }),
      })

      const result = await res.json()

      if (!res.ok) {
        toast.error(result.error || 'خطا در ذخیره پرسنل')
        return
      }

      toast.success(isNewMode ? 'پرسنل با موفقیت ایجاد شد' : 'پرسنل با موفقیت ویرایش شد')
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
            {isNewMode ? 'ایجاد پرسنل جدید' : 'ویرایش پرسنل'}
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
                    ? 'ایجاد پرسنل'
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
                    <CardTitle className="text-2sm">اطلاعات شخصی</CardTitle>
                  </CardHeader>
                  <CardContent className="p-5 space-y-5">
                    {/* First Name */}
                    <div className="flex flex-col gap-2.5">
                      <Label htmlFor="firstName" className="text-xs leading-3">
                        نام <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="firstName"
                        placeholder="مثال: علی"
                        {...form.register('firstName')}
                      />
                      {form.formState.errors.firstName && (
                        <p className="text-xs text-destructive">
                          {form.formState.errors.firstName.message}
                        </p>
                      )}
                    </div>

                    {/* Last Name */}
                    <div className="flex flex-col gap-2.5">
                      <Label htmlFor="lastName" className="text-xs leading-3">
                        نام خانوادگی <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="lastName"
                        placeholder="مثال: احمدی"
                        {...form.register('lastName')}
                      />
                      {form.formState.errors.lastName && (
                        <p className="text-xs text-destructive">
                          {form.formState.errors.lastName.message}
                        </p>
                      )}
                    </div>

                    {/* National Code */}
                    <div className="flex flex-col gap-2.5">
                      <Label htmlFor="nationalCode" className="text-xs leading-3">
                        کد ملی <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="nationalCode"
                        placeholder="1234567890"
                        maxLength={10}
                        disabled={isEditMode}
                        {...form.register('nationalCode')}
                      />
                      {form.formState.errors.nationalCode && (
                        <p className="text-xs text-destructive">
                          {form.formState.errors.nationalCode.message}
                        </p>
                      )}
                      {isEditMode && (
                        <Alert variant="info" appearance="light" size="sm">
                          <AlertIcon>
                            <KeenIcon icon="information-2" className="text-base" />
                          </AlertIcon>
                          <AlertDescription>
                            کد ملی بعد از ثبت قابل ویرایش نیست. برای اصلاح کد ملی اشتباه: این پرسنل را از منوی
                            عملیات «حذف پرسنل» کنید، سپس با کد ملی صحیح یک پرسنل جدید بسازید. اگر تا کنون فیشی
                            برای او ثبت نشده، می‌توانید از تب «پرسنل حذف‌شده» او را برای همیشه حذف کنید؛ در غیر
                            این صورت رکورد قدیمی (همراه با فیش‌های ثبت‌شده) به‌صورت حذف‌شده باقی می‌ماند.
                          </AlertDescription>
                        </Alert>
                      )}
                    </div>

                    {/* Mobile */}
                    <div className="flex flex-col gap-2.5">
                      <Label htmlFor="mobile" className="text-xs leading-3">
                        شماره موبایل <span className="text-muted-foreground">(اختیاری)</span>
                      </Label>
                      <Input
                        id="mobile"
                        placeholder="09123456789"
                        maxLength={11}
                        {...form.register('mobile')}
                      />
                      {form.formState.errors.mobile && (
                        <p className="text-xs text-destructive">
                          {form.formState.errors.mobile.message}
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Employment Info Card */}
                <Card className="rounded-md">
                  <CardHeader className="min-h-[38px] bg-accent/50">
                    <CardTitle className="text-2sm">اطلاعات استخدامی</CardTitle>
                  </CardHeader>
                  <CardContent className="p-5 space-y-5">
                    {/* Personnel Code */}
                    <div className="flex flex-col gap-2.5">
                      <Label htmlFor="personnelCode" className="text-xs leading-3">
                        کد پرسنلی <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="personnelCode"
                        placeholder="مثال: P-1001"
                        {...form.register('personnelCode')}
                      />
                      {form.formState.errors.personnelCode && (
                        <p className="text-xs text-destructive">
                          {form.formState.errors.personnelCode.message}
                        </p>
                      )}
                    </div>

                    {/* Contract Selection */}
                    <div className="flex flex-col gap-2.5">
                      <Label className="text-xs leading-3">
                        پیمان <span className="text-destructive">*</span>
                      </Label>
                      <Select
                        value={form.watch('contractId') || undefined}
                        onValueChange={(value) => form.setValue('contractId', value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="انتخاب پیمان" />
                        </SelectTrigger>
                        <SelectContent>
                          {contracts.map((contract: any) => (
                            <SelectItem key={contract.id} value={contract.id}>
                              {contract.name}
                              {contract.province ? ` - ${contract.province}` : ''}
                              {contract.city ? `${contract.province ? '، ' : ' - '}${contract.city}` : ''}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {form.formState.errors.contractId && (
                        <p className="text-xs text-destructive">
                          {form.formState.errors.contractId.message}
                        </p>
                      )}
                    </div>

                    {/* Join Date */}
                    <div className="flex flex-col gap-2.5">
                      <Label className="text-xs leading-3">
                        تاریخ استخدام <span className="text-muted-foreground">(اختیاری)</span>
                      </Label>
                      <JalaliDatePicker
                        value={form.watch('joinDate')}
                        onChange={(date) => form.setValue('joinDate', date)}
                      />
                      {form.formState.errors.joinDate && (
                        <p className="text-xs text-destructive">
                          {form.formState.errors.joinDate.message}
                        </p>
                      )}
                    </div>

                    {/* Leave Date */}
                    <div className="flex flex-col gap-2.5">
                      <Label className="text-xs leading-3">تاریخ ترک کار (اختیاری)</Label>
                      <JalaliDatePicker
                        value={form.watch('leaveDate') || undefined}
                        onChange={(date) => form.setValue('leaveDate', date)}
                      />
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
