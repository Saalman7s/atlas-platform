import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { KeenIcon } from '@/components/ui/keenicons'
import { PromotionForm } from '../../_components/promotion-form'

export const metadata = { title: 'ویرایش تبلیغ | سامانه مدیریت اعتبارات' }

export default async function EditPromotionPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) redirect('/auth/login')

  const { id } = await params
  const promo = await db.promotion.findUnique({ where: { id } })
  if (!promo) notFound()

  if (promo.status === 'COMPLETED' || promo.status === 'CANCELLED') {
    redirect('/dashboard/promotions')
  }

  const initialData = {
    id: promo.id,
    status: promo.status,
    code: promo.code,
    title: promo.title,
    type: promo.type as any,
    channel: promo.channel as any,
    startDate: promo.startDate.toISOString().split('T')[0],
    endDate: promo.endDate.toISOString().split('T')[0],
    budget: Number(promo.budget),
    targetAudience: promo.targetAudience ?? '',
    expectedROI: promo.expectedROI ? Number(promo.expectedROI) : undefined,
    description: promo.description ?? '',
  }

  return (
    <div className="container-fluid py-6 px-6 max-w-4xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href={`/dashboard/promotions/${id}`} className="text-muted-foreground hover:text-foreground transition-colors">
          <KeenIcon icon="arrow-right" className="text-sm" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-foreground">ویرایش تبلیغ</h1>
          <p className="text-muted-foreground text-sm mt-1 font-mono">{promo.code}</p>
        </div>
      </div>
      <PromotionForm initialData={initialData} isEdit />
    </div>
  )
}
