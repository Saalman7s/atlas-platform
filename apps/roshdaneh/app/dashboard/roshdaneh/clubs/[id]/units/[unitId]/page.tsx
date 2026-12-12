import { redirect } from 'next/navigation'

export default async function ClubUnitRedirect({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  redirect(`/dashboard/roshdaneh/clubs/${id}`)
}
