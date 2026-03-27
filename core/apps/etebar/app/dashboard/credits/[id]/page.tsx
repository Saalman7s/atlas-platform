import { CreditDetail } from '../_components/credit-detail'

export const metadata = { title: 'جزئیات اعتبار | اعتبار' }

export default async function CreditDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <CreditDetail id={id} />
}
