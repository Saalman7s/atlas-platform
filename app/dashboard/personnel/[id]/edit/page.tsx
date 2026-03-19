'use client'

import { use } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import Link from 'next/link'
import { KeenIcon } from '@/components/ui/keenicons'
import { Skeleton } from '@/components/ui/skeleton'
import { PersonnelForm } from '../../_components/personnel-form'
import { usePersonnel, useUpdatePersonnel } from '@/hooks/use-personnel'
import type { PersonnelFormValues } from '@/lib/validations/personnel'

interface Props {
  params: Promise<{ id: string }>
}

export default function EditPersonnelPage({ params }: Props) {
  const { id } = use(params)
  const router = useRouter()
  const { data, isLoading, isError } = usePersonnel(id)
  const updateMutation = useUpdatePersonnel()

  async function handleSubmit(formData: PersonnelFormValues) {
    await updateMutation.mutateAsync({ id, data: formData }, {
      onSuccess: () => {
        toast.success('اطلاعات پرسنل با موفقیت بروزرسانی شد')
        router.push(`/dashboard/personnel/${id}`)
      },
      onError: (err: Error) => {
        toast.error(err.message || 'خطا در بروزرسانی اطلاعات')
      },
    })
  }

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-8 w-64" />
        <div className="bg-card rounded-xl border border-border p-6 shadow-sm space-y-4">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
        </div>
      </div>
    )
  }

  if (isError || !data?.data) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3 text-muted-foreground">
        <KeenIcon icon="information-2" className="text-3xl text-destructive" />
        <p>خطا در بارگذاری اطلاعات پرسنل</p>
        <Link href="/dashboard/personnel" className="text-primary text-sm hover:underline">
          بازگشت به لیست
        </Link>
      </div>
    )
  }

  const person = data.data

  const defaultValues: Partial<PersonnelFormValues> = {
    personnelCode: person.personnelCode ?? '',
    nationalCode: person.nationalCode ?? '',
    firstName: person.firstName ?? '',
    lastName: person.lastName ?? '',
    fatherName: person.fatherName ?? '',
    birthDate: person.birthDate ? new Date(person.birthDate).toLocaleDateString('fa-IR') : '',
    gender: person.gender ?? 'MALE',
    mobile: person.mobile ?? '',
    phone: person.phone ?? '',
    email: person.email ?? '',
    department: person.department ?? '',
    position: person.position ?? '',
    employmentType: person.employmentType ?? 'PERMANENT',
    employmentDate: person.employmentDate ? new Date(person.employmentDate).toLocaleDateString('fa-IR') : '',
    bankName: person.bankName ?? '',
    bankAccount: person.bankAccount ?? '',
    shebaNumber: person.shebaNumber ?? '',
    maxCreditAmount: person.maxCredit ? Number(person.maxCredit) : 0,
    address: person.address ?? '',
    postalCode: person.postalCode ?? '',
    city: person.city ?? '',
    province: person.province ?? '',
    status: person.status ?? 'ACTIVE',
  }

  return (
    <div className="space-y-5">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/dashboard" className="hover:text-foreground">داشبورد</Link>
        <KeenIcon icon="arrow-left" className="text-xs" />
        <Link href="/dashboard/personnel" className="hover:text-foreground">پرسنل</Link>
        <KeenIcon icon="arrow-left" className="text-xs" />
        <Link href={`/dashboard/personnel/${id}`} className="hover:text-foreground">
          {person.firstName} {person.lastName}
        </Link>
        <KeenIcon icon="arrow-left" className="text-xs" />
        <span className="text-foreground">ویرایش</span>
      </div>

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">ویرایش اطلاعات پرسنل</h1>
        <p className="text-muted-foreground text-sm mt-1">
          {person.firstName} {person.lastName} — کد: {person.personnelCode}
        </p>
      </div>

      {/* Form */}
      <div className="bg-card rounded-xl border border-border p-6 shadow-sm">
        <PersonnelForm
          defaultValues={defaultValues}
          onSubmit={handleSubmit}
          isLoading={updateMutation.isPending}
          submitLabel="ذخیره تغییرات"
        />
      </div>
    </div>
  )
}
