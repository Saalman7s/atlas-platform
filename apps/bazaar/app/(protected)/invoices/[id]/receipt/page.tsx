import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { ReceiptView } from './receipt-view'

export const metadata = { title: 'چاپ فیش | بازار' }

export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const session = await getServerSession(authOptions)
  const organizationId = (session?.user as { organizationId?: string } | undefined)?.organizationId
  if (!session || !organizationId) redirect('/pos')

  // نام سازمان برای سربرگ فیش — GET /api/invoices/[id] این را برنمی‌گرداند (فقط
  // فاکتور خودش)، پس همین یک کوئری سبک اینجا مستقیم زده می‌شود؛ چک مالکیت خودِ
  // فاکتور همان‌جا در آن route انجام می‌شود (organizationId !== user.organizationId).
  const organization = await db.organization.findUnique({
    where: { id: organizationId },
    select: { name: true },
  })

  return <ReceiptView invoiceId={id} organizationName={organization?.name ?? ''} />
}
