import { ContractDetail } from '../_components/contract-detail'

export const metadata = { title: 'جزئیات قرارداد | اعتبار' }

export default async function ContractDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <ContractDetail id={id} />
}
