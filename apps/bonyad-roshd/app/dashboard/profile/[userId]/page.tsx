import ProfileCard from './profile-card'

export default async function MemberProfilePage({ params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params
  return <ProfileCard userId={userId} />
}
