import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { KeenIcon } from '@/components/ui/keenicons'
import { ContractForm } from '../../_components/contract-form'

export const metadata = { title: 'ویرایش قرارداد | سامانه مدیریت اعتبارات' }

export default async function EditContractPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return notFound()

  const { id } = await params

  const contract = await db.contract.findUnique({ where: { id } })
  if (!contract) return notFound()

  if (contract.status === 'EXPIRED' || contract.status === 'TERMINATED') {
    redirect(`/dashboard/contracts/${id}`)
  }

  return (
    <div className="container-fluid py-6 px-6 max-w-4xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href={`/dashboard/contracts/${id}`} className="text-muted-foreground hover:text-foreground transition-colors">
          <KeenIcon icon="arrow-right" className="text-sm" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-foreground">ویرایش قرارداد</h1>
          <p className="text-muted-foreground text-sm mt-1" dir="ltr">{contract.contractNumber} — {contract.title}</p>
        </div>
      </div>

      <ContractForm
        isEdit
        initialData={{
          id: contract.id,
          status: contract.status,
          contractNumber: contract.contractNumber,
          title: contract.title,
          supplierId: contract.supplierId ?? '',
          type: contract.type as any,
          startDate: contract.startDate.toISOString().split('T')[0],
          endDate: contract.endDate.toISOString().split('T')[0],
          totalAmount: Number(contract.totalAmount),
          maxCreditAmount: contract.maxCreditAmount ? Number(contract.maxCreditAmount) : undefined,
          interestRate: contract.interestRate ? Number(contract.interestRate) : undefined,
          description: contract.description ?? '',
          terms: contract.terms ?? '',
        }}
      />
    </div>
  )
}
