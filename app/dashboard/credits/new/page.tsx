import { CreditForm } from '../_components/credit-form'
import { KeenIcon } from '@/components/ui/keenicons'
import Link from 'next/link'

export const metadata = { title: 'اعتبار جدید | سامانه مدیریت اعتبارات' }

export default function NewCreditPage() {
  return (
    <div className="space-y-5 max-w-3xl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/credits" className="text-muted-foreground hover:text-foreground transition-colors">
          <KeenIcon icon="arrow-right" className="text-sm" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold">تخصیص اعتبار جدید</h1>
          <p className="text-muted-foreground text-sm mt-1">ثبت اعتبار برای پرسنل</p>
        </div>
      </div>
      <CreditForm />
    </div>
  )
}
