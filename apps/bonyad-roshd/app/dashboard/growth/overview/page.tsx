import Link from 'next/link'
import { Sparkles, Trophy, Route, GraduationCap, Users, ArrowLeft, CalendarDays, UserCheck } from 'lucide-react'
import {
  Badge, Button, Card, CardContent, CardHeading, CardHeader, CardTitle, CardToolbar, Container, EmptyState, Progress,
  Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle,
} from '@atlas/ui'
import { GrowthStatCard } from '../_components/stat-card'
import { getGrowthScope } from '@/lib/roshdaneh/scope'
import { getGrowthOverview, listTracks } from '@/lib/roshdaneh/service'

const levelLabels: Record<string, string> = {
  FOUNDATION: 'پایه',
  INTERMEDIATE: 'میانی',
  ADVANCED: 'پیشرفته',
}

export default async function GrowthOverviewPage() {
  const { user, organizationId } = await getGrowthScope()
  const [overview, tracks] = await Promise.all([
    getGrowthOverview(organizationId, user.id),
    listTracks(organizationId, user.id),
  ])

  const myTracks = tracks.filter((track) => track.enrolled)
  const suggestions = tracks.filter((track) => !track.enrolled).slice(0, 3)
  const totalSteps = tracks.reduce((sum, track) => sum + track.stepCount, 0)

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>رشدانه+</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              مسیر رشد شما، باشگاه‌های جامعه و پیوند با اکوسیستم رشدانه در یک نگاه.
            </p>
          </ToolbarHeading>
          <ToolbarActions>
            <Button variant="outline" size="sm" asChild>
              <Link href="/dashboard/growth/clubs"><Users className="me-1 size-4" />باشگاه‌ها</Link>
            </Button>
            <Button variant="primary" size="sm" asChild>
              <Link href="/dashboard/growth/tracks"><Route className="me-1 size-4" />مسیرهای رشد</Link>
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container className="flex flex-col gap-5">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
          <GrowthStatCard
            icon={Sparkles}
            label="امتیاز رشد"
            value={String(overview.points)}
            sub="از گام‌های تکمیل‌شده"
            color="text-primary bg-primary/10"
          />
          <GrowthStatCard
            icon={Route}
            label="مسیرهای فعال"
            value={String(overview.activeTracks)}
            sub={`${overview.completedTracks} مسیر تکمیل‌شده`}
            color="text-info bg-info/10"
          />
          <GrowthStatCard
            icon={Trophy}
            label="گام‌های تکمیل‌شده"
            value={String(overview.completedSteps)}
            sub={`از ${totalSteps} گام در ${overview.availableTracks} مسیر`}
            color="text-success bg-success/10"
          />
          <GrowthStatCard
            icon={GraduationCap}
            label="باشگاه‌های من"
            value={String(overview.joinedClubs)}
            sub={`${overview.availableClubs} باشگاه فعال`}
            color="text-warning bg-warning/10"
          />
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardHeading>
                <CardTitle>مسیرهای رشد من</CardTitle>
              </CardHeading>
              <CardToolbar>
                <Link href="/dashboard/growth/tracks" className="text-xs font-medium text-primary hover:underline">همهٔ مسیرها</Link>
              </CardToolbar>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {myTracks.length === 0 ? (
                <EmptyState
                  variant="plain"
                  art="comingSoon"
                  title="هنوز مسیری انتخاب نکرده‌اید"
                  description="از میان مسیرهای رشد، یکی را انتخاب کنید و اولین گام را بردارید."
                  actionLabel="دیدن مسیرها"
                  actionHref="/dashboard/growth/tracks"
                />
              ) : (
                myTracks.map((track) => {
                  const nextStep = track.steps.find((step) => step.status !== 'COMPLETED')
                  return (
                    <Link
                      key={track.id}
                      href={`/dashboard/growth/tracks/${track.slug}`}
                      className="rounded-lg border border-border p-4 transition-colors hover:border-primary/40 hover:bg-muted/40"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-foreground">{track.title}</span>
                          <Badge variant={track.enrollmentStatus === 'COMPLETED' ? 'success' : 'secondary'}>
                            {track.enrollmentStatus === 'COMPLETED' ? 'تکمیل‌شده' : `${track.percent}٪`}
                          </Badge>
                        </div>
                        <span className="text-xs text-muted-foreground">{track.completedSteps} از {track.stepCount} گام</span>
                      </div>
                      <Progress value={track.percent} className="mt-3" />
                      <p className="mt-2 text-xs text-muted-foreground">
                        {nextStep ? `گام بعدی: ${nextStep.title}` : 'همهٔ گام‌ها تکمیل شده‌اند — آفرین!'}
                      </p>
                    </Link>
                  )
                })
              )}
            </CardContent>
          </Card>

          <div className="flex flex-col gap-5">
            <Card>
              <CardHeader>
                <CardHeading>
                  <CardTitle>پیوند با اکوسیستم</CardTitle>
                </CardHeading>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-muted-foreground"><CalendarDays className="size-4" />دورهٔ فعال میزبان</span>
                  <span className="font-medium">{overview.ecosystem.activeEventName ?? 'بدون دوره'}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-muted-foreground"><Users className="size-4" />میهمانان ثبت‌شده</span>
                  <span className="font-medium">{overview.ecosystem.guests}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-muted-foreground"><UserCheck className="size-4" />خادمان</span>
                  <span className="font-medium">{overview.ecosystem.khadems}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-muted-foreground"><Users className="size-4" />اعضای سازمان</span>
                  <span className="font-medium">{overview.members}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">نظرسنجی میهمانان</span>
                  <Badge variant={overview.ecosystem.surveyEnabled ? 'success' : 'outline'}>
                    {overview.ecosystem.surveyEnabled ? 'فعال' : 'غیرفعال'}
                  </Badge>
                </div>
                <Link href="/dashboard/hosting/overview" className="inline-flex items-center gap-1 pt-1 text-xs font-medium text-primary hover:underline">
                  رفتن به ماژول میزبان <ArrowLeft className="size-3.5" />
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardHeading>
                  <CardTitle>ادامهٔ مسیر</CardTitle>
                </CardHeading>
              </CardHeader>
              <CardContent>
                {overview.continueTrack ? (
                  <div className="space-y-2">
                    <p className="font-medium">{overview.continueTrack.title}</p>
                    <Progress value={overview.continueTrack.percent} />
                    <p className="text-xs text-muted-foreground">
                      {overview.continueTrack.nextStep ?? 'همهٔ گام‌ها تکمیل شده‌اند'}
                    </p>
                    <Button variant="outline" size="sm" asChild className="mt-1">
                      <Link href={`/dashboard/growth/tracks/${overview.continueTrack.slug}`}>ادامه بده</Link>
                    </Button>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">مسیر فعالی در جریان نیست؛ یک مسیر تازه شروع کنید.</p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {suggestions.length > 0 && (
          <Card>
            <CardHeader>
              <CardHeading>
                <CardTitle>پیشنهاد برای شروع</CardTitle>
              </CardHeading>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {suggestions.map((track) => (
                <Link
                  key={track.id}
                  href={`/dashboard/growth/tracks/${track.slug}`}
                  className="rounded-lg border border-border p-4 transition-colors hover:border-primary/40 hover:bg-muted/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{track.title}</span>
                    <Badge variant="outline">{levelLabels[track.level] ?? track.level}</Badge>
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{track.summary}</p>
                  <p className="mt-3 text-xs text-muted-foreground">{track.stepCount} گام · {track.learnerCount} یادگیرنده</p>
                </Link>
              ))}
            </CardContent>
          </Card>
        )}
      </Container>
    </>
  )
}
