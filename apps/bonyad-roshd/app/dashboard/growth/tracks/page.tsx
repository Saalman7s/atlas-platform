import Link from 'next/link'
import { Badge, Button, Card, CardContent, Container, EmptyState, Progress, Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { getGrowthScope } from '@/lib/roshdaneh/scope'
import { listTracks } from '@/lib/roshdaneh/service'
import { EnrollButton } from '../_components/enroll-button'

export const metadata = { title: 'مسیرهای رشد' }

const levelLabels: Record<string, string> = {
  FOUNDATION: 'پایه',
  INTERMEDIATE: 'میانی',
  ADVANCED: 'پیشرفته',
}

const levelVariants: Record<string, 'secondary' | 'info' | 'warning'> = {
  FOUNDATION: 'secondary',
  INTERMEDIATE: 'info',
  ADVANCED: 'warning',
}

export default async function GrowthTracksPage() {
  const { user, organizationId } = await getGrowthScope()
  const tracks = await listTracks(organizationId, user.id)

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>مسیرهای رشد</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              هر مسیر از چند گام کوتاه ساخته شده است؛ با تکمیل هر گام امتیاز رشد می‌گیرید.
            </p>
          </ToolbarHeading>
          <ToolbarActions>
            <Button variant="outline" size="sm" asChild>
              <Link href="/dashboard/growth/overview">نمای کلی</Link>
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container className="flex flex-col gap-5">
        {tracks.length === 0 ? (
          <EmptyState
            art="comingSoon"
            title="مسیری ثبت نشده است"
            description="مسیرهای رشد هنوز برای این سازمان تعریف نشده‌اند. پس از تعریف، این‌جا نمایش داده می‌شوند."
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {tracks.map((track) => (
              <Card key={track.id} className="flex flex-col">
                <CardContent className="flex grow flex-col gap-3 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-semibold text-foreground">{track.title}</h3>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {track.stepCount} گام · {track.learnerCount} یادگیرنده
                      </p>
                    </div>
                    <Badge variant={levelVariants[track.level] ?? 'secondary'} className="text-2xs">
                      {levelLabels[track.level] ?? track.level}
                    </Badge>
                  </div>

                  <p className="line-clamp-3 text-sm text-muted-foreground">{track.summary}</p>

                  <div className="mt-auto space-y-3">
                    {track.enrolled ? (
                      <>
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>{track.completedSteps} از {track.stepCount} گام</span>
                          <span>{track.percent}٪</span>
                        </div>
                        <Progress value={track.percent} />
                        <Button variant="outline" size="sm" asChild className="w-full">
                          <Link href={`/dashboard/growth/tracks/${track.slug}`}>
                            {track.enrollmentStatus === 'COMPLETED' ? 'مرور مسیر' : 'ادامهٔ مسیر'}
                          </Link>
                        </Button>
                      </>
                    ) : (
                      <EnrollButton trackId={track.id} />
                    )}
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
