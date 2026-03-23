'use client'

import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import Link from 'next/link'
import { KeenIcon } from '@/components/ui/keenicons'
import { Button } from '@/components/ui/button'
import { PersonnelForm } from '../_components/personnel-form'
import { useCreatePersonnel } from '@/hooks/use-personnel'
import type { PersonnelFormValues } from '@/lib/validations/personnel'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar'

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
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>افزودن پرسنل جدید</ToolbarTitle>
            <p className="text-sm text-muted-foreground">اطلاعات پرسنل جدید را وارد کنید</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Link href="/dashboard/personnel">
              <Button variant="outline" size="sm">
                <KeenIcon icon="arrow-right" className="me-1.5" />
                بازگشت
              </Button>
            </Link>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <div className="bg-card rounded-xl border border-border p-6 shadow-sm max-w-4xl">
          <PersonnelForm
            onSubmit={handleSubmit}
            isLoading={createMutation.isPending}
            submitLabel="ثبت پرسنل"
          />
        </div>
      </Container>
    </>
  )
}
