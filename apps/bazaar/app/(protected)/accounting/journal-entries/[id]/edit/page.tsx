// فاز ۲۴ گام ۲ / کارت ۱۷ — صفحهٔ ویرایش سند حسابداری (server guard، مثل الگوی کارت ۱۶).
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { JournalEntryEditView } from './journal-entry-edit-view'

export const metadata = { title: 'ویرایش سند | بازار' }

export default async function JournalEntryEditPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  const { id } = await params

  return <JournalEntryEditView id={id} />
}
