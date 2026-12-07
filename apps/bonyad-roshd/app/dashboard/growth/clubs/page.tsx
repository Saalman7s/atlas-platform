import Link from 'next/link'
import { CalendarDays, Users } from 'lucide-react'
import { Badge, Button, Card, CardContent, Container, EmptyState, Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { getGrowthScope } from '@/lib/roshdaneh/scope'
import { listClubs } from '@/lib/roshdaneh/service'
import { ClubMembershipButton } from '../_components/club-membership-button'

export const metadata = { title: 'باشگاه‌های رشدانه' }

const categoryLabels: Record<string, string> = {
  TRAINING: 'متربی',
  FAMILY: 'خانواده',
  SERVICE: 'خدمت',
  MEDIA: 'رسانه',
  GENERAL: 'عمومی',
}

export default async function GrowthClubsPage() {
  const { user, organizationId } = await getGrowthScope()
  const clubs = await listClubs(organizationId, user.id)

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>باشگاه‌های رشدانه</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              باشگاه‌ها محل همراهی اعضا حول یک هدف مشترک‌اند؛ عضویت آزاد و بدون هزینه است.
            </p>
          </ToolbarHeading>
          <ToolbarActions>
            <Button variant="outline" size="sm" asChild>
              <Link href="/dashboard/growth/community">جامعهٔ رشدانه</Link>
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container className="flex flex-col gap-5">
        {clubs.length === 0 ? (
          <EmptyState
            art="staff"
            title="باشگاهی ثبت نشده است"
            description="باشگاه‌های رشدانه هنوز برای این سازمان تعریف نشده‌اند."
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {clubs.map((club) => (
              <Card key={club.id} className="flex flex-col">
                <CardContent className="flex grow flex-col gap-3 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-semibold text-foreground">{club.name}</h3>
                      <p className="mt-1 text-xs text-muted-foreground">{club.summary}</p>
                    </div>
                    <Badge variant={club.joined ? 'success' : club.status === 'OPEN' ? 'outline' : 'secondary'} className="text-2xs">
                      {club.joined ? 'عضو' : club.status === 'OPEN' ? 'باز' : club.status === 'FULL' ? 'تکمیل' : 'بسته'}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-2xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1"><Users className="size-3.5" />{club.memberCount} عضو{club.capacity ? ` از ${club.capacity}` : ''}</span>
                    {club.meetingDay && <span className="inline-flex items-center gap-1"><CalendarDays className="size-3.5" />{club.meetingDay}</span>}
                    <Badge variant="secondary" className="text-2xs">{categoryLabels[club.category] ?? club.category}</Badge>
                  </div>

                  {club.description && <p className="line-clamp-3 text-sm text-muted-foreground">{club.description}</p>}

                  <div className="mt-auto pt-2">
                    <ClubMembershipButton clubId={club.id} joined={club.joined} disabled={club.isFull || club.status !== 'OPEN'} />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </Container>
    </>
  )
}
