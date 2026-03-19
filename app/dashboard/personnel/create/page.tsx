'use client'

import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import Link from 'next/link'
import { KeenIcon } from '@/components/ui/keenicons'
import { PersonnelForm } from '../_components/personnel-form'
import { useCreatePersonnel } from '@/hooks/use-personnel'
import type { PersonnelFormValues } from '@/lib/validations/personnel'

export default function CreatePersonnelPage() {
  const router = useRouter()
  const createMutation = useCreatePersonnel()

  async function handleSubmit(data: PersonnelFormValues) {
    await createMutation.mutateAsync(data, {
      onSuccess: () => {
        toast.success('پرسنل با موفقیت ثبت شد')
        router.push('/dashboard/personnel')
      },
      onError: (err: Error) => {
        toast.error(err.message || 'خطا در ثبت پرسنل')
      },
    })
  }

  return (
    <div className="space-y-5">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/dashboard" className="hover:text-foreground">داشبورد</Link>
        <KeenIcon icon="arrow-left" className="text-xs" />
        <Link href="/dashboard/personnel" className="hover:text-foreground">پرسنل</Link>
        <KeenIcon icon="arrow-left" className="text-xs" />
        <span className="text-foreground">افزودن پرسنل</span>
      </div>

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">افزودن پرسنل جدید</h1>
        <p className="text-muted-foreground text-sm mt-1">اطلاعات پرسنل جدید را وارد کنید</p>
      </div>

      {/* Form */}
      <div className="bg-card rounded-xl border border-border p-6 shadow-sm">
        <PersonnelForm
          onSubmit={handleSubmit}
          isLoading={createMutation.isPending}
          submitLabel="ثبت پرسنل"
        />
      </div>
    </div>
  )
}
