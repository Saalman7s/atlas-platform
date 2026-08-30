import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { ReceiptView } from './receipt-view'

export const metadata = { title: 'چاپ فیش | بازار' }

export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const session = await getServerSession(authOptions)
  const organizationId = (session?.user as { organizationId?: string } | undefined)?.organizationId
  if (!session || !organizationId) redirect('/pos')

  // اطلاعات فروشگاه (نام، تلفن، آدرس، فوتر، لوگو) از StoreSettingsProvider می‌آید —
  // قبلاً این‌جا فقط `organization.name` جدا کوئری می‌شد و بقیهٔ سربرگ فیش اصلاً وجود
  // نداشت. چک مالکیت خودِ فاکتور در GET /api/invoices/[id] انجام می‌شود.
  return <ReceiptView invoiceId={id} />
}
