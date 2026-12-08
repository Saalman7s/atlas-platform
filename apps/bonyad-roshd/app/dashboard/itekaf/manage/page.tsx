import { redirect } from 'next/navigation'
import { getItekafManagerScope } from '@/lib/itekaf/access'
import ItekafManager from './manager'

export default async function ManageItekafPage() {
  const manager = await getItekafManagerScope()
  if (!manager) redirect('/dashboard/itekaf')
  return <ItekafManager />
}
