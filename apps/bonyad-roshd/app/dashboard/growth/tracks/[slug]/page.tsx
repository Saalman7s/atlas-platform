import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Container, Progress, Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { getGrowthScope } from '@/lib/roshdaneh/scope'
import { getTrack } from '@/lib/roshdaneh/service'
import { EnrollButton } from '../../_components/enroll-button'
import { StepChecklist } from '../../_components/step-checklist'

interface PageProps {
  params: Promise<{ slug: string }>
}

const levelLabels: Record<string, string> = {
  FOUNDATION: 'پایه',
  INTERMEDIATE: 'میانی',
  ADVANCED: 'پیشرفته',
}

export default async function GrowthTrackPage({ params }: PageProps) {
  const { slug } = await params
  const { user, organizationId } = await getGrowthScope()
  const track = await getTrack(organizationId, user.id, slug)
  if (!track) notFound()

  const earnedPoints = track.steps
    .filter((step) => step.status === 'COMPLETED')
    .reduce((sum, step) => sum + step.points, 0)
  const totalPoints = track.steps.reduce((sum, step) => sum + step.points, 0)

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <div className="flex flex-wrap items-center gap-2">
              <ToolbarTitle>{track.title}</ToolbarTitle>
              <Badge variant="outline" className="text-2xs">{levelLabels[track.level] ?? track.level}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">{track.summary}</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Button variant="outline" size="sm" asChild>
              <Link href="/dashboard/growth/tracks">بازگشت به مسیرها</Link>
            </Button>
            {!track.enrolled && <EnrollButton trackId={track.id} />}
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>گام‌های مسیر</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {!track.enrolled && (
              <p className="rounded-md border border-dashed p-3 text-xs text-muted-foreground">
                برای ثبت پیشرفت و دریافت امتیاز، ابتدا در این مسیر ثبت‌نام کنید.
              </p>
            )}
            <StepChecklist steps={track.steps} enrolled={track.enrolled} />
          </CardContent>
        </Card>

        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle>پیشرفت شما</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">تکمیل مسیر</span>
                  <span className="font-semibold">{track.percent}٪</span>
                </div>
                <Progress value={track.percent} />
              </div>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-md bg-muted/50 p-3">
                  <dt className="text-2xs text-muted-foreground">گام‌ها</dt>
                  <dd className="font-semibold">{track.completedSteps} از {track.stepCount}</dd>
                </div>
                <div className="rounded-md bg-muted/50 p-3">
                  <dt className="text-2xs text-muted-foreground">امتیاز</dt>
                  <dd className="font-semibold">{earnedPoints} از {totalPoints}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>باشگاه‌های مرتبط</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <p>پس از پیشرفت در مسیر، می‌توانید در باشگاه‌های جامعهٔ رشدانه عضو شوید و با دیگران همراه شوید.</p>
              <Button variant="outline" size="sm" asChild>
                <Link href="/dashboard/growth/clubs">دیدن باشگاه‌ها</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </Container>
    </>
  )
}
