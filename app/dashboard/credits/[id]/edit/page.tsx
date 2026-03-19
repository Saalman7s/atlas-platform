import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { KeenIcon } from '@/components/ui/keenicons'
import { CreditForm } from '../../_components/credit-form'

export const metadata = { title: 'ویرایش اعتبار | سامانه مدیریت اعتبارات' }

export default async function EditCreditPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return notFound()

  const { id } = await params

  const credit = await db.credit.findUnique({ where: { id: id } })
  if (!credit || credit.status !== 'PENDING') return notFound()

  if (session.user.role !== 'SUPER_ADMIN' && session.user.organizationId &&
    credit.organizationId !== session.user.organizationId) {
    return notFound()
  }

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="flex items-center gap-3">
        <Link href={`/dashboard/credits/${id}`} className="text-muted-foreground hover:text-foreground transition-colors">
          <KeenIcon icon="arrow-right" className="text-sm" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold">ویرایش اعتبار</h1>
          <p className="text-muted-foreground text-sm mt-1" dir="ltr">{credit.creditNumber}</p>
        </div>
      </div>
      <CreditForm
        creditId={id}
        defaultValues={{
          personnelId: credit.personnelId,
          supplierId: credit.supplierId ?? '',
          creditType: credit.creditType as any,
          totalAmount: Number(credit.totalAmount),
          installmentCount: credit.installmentCount,
          interestRate: Number(credit.interestRate),
          startDate: credit.startDate,
          description: credit.description ?? '',
        }}
      />
    </div>
  )
}
