import Link from 'next/link'
import { KeenIcon } from '@/components/ui/keenicons'
import { ContractForm } from '../_components/contract-form'

export const metadata = { title: 'قرارداد جدید | سامانه مدیریت اعتبارات' }

export default function NewContractPage() {
  return (
    <div className="container-fluid py-6 px-6 max-w-4xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/dashboard/contracts" className="text-muted-foreground hover:text-foreground transition-colors">
          <KeenIcon icon="arrow-right" className="text-sm" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-foreground">قرارداد جدید</h1>
          <p className="text-muted-foreground text-sm mt-1">ثبت قرارداد جدید با فروشگاه</p>
        </div>
      </div>

      <ContractForm />
    </div>
  )
}
