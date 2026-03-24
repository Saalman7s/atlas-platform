import { PromotionDetail } from '../_components/promotion-detail'

export const metadata = { title: 'جزئیات تبلیغ | اعتبار' }

export default async function PromotionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <PromotionDetail id={id} />
}
