import Link from 'next/link'
import { KeenIcon } from '@/components/ui/keenicons'
import { PromotionForm } from '../_components/promotion-form'

export const metadata = { title: 'تبلیغ جدید | سامانه مدیریت اعتبارات' }

export default function NewPromotionPage() {
  return (
    <div className="container-fluid py-6 px-6 max-w-4xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/dashboard/promotions" className="text-muted-foreground hover:text-foreground transition-colors">
          <KeenIcon icon="arrow-right" className="text-sm" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-foreground">تبلیغ جدید</h1>
          <p className="text-muted-foreground text-sm mt-1">ثبت کمپین یا تبلیغ جدید</p>
        </div>
      </div>
      <PromotionForm />
    </div>
  )
}
