import ClubManager from './manager'

export default async function ClubManagementPage({ searchParams }: { searchParams: Promise<{ club?: string }> }) {
  const { club = '' } = await searchParams
  return <ClubManager initialClubId={club} />
}
