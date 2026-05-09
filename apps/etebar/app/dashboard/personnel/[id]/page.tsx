import { Fragment } from 'react';
import Link from 'next/link';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/current-user';
import { redirect, notFound } from 'next/navigation';
import { toJalali } from '@atlas/persian-date';
import { Container } from '@/components/common/container';
import { UserAvatar } from '@/components/ui/user-avatar';
import { UserHero } from '@/components/common/user-hero';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AboutCard } from './_components/about-card';
import { WorkExperienceCard } from './_components/work-experience-card';
import { CreditTableCard } from './_components/credit-table-card';
import { introductionStatusLabels, introductionStatusVariants } from '@/lib/constants/introduction';

export default async function PersonnelProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAuth().catch(() => null);
  if (!user) redirect('/login');

  const { id } = await params;
  const where = user.role === 'SUPER_ADMIN' ? { id } : { id, organizationId: user.organizationId ?? '' };
  const person = await db.personnel.findFirst({ where });
  if (!person) notFound();

  const [credits, latestCredit] = await Promise.all([
    db.creditRequest.findMany({
      where: { personnelId: id },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
    db.creditRequest.findFirst({
      where: { personnelId: id },
      select: { status: true, monthlyLimit: true, approvedAt: true },
      orderBy: { createdAt: 'desc' },
    }),
  ]);
  const introductions = await db.introduction.findMany({
    where: { personnelId: id, status: 'ACTIVE' },
    orderBy: { createdAt: 'desc' },
    take: 5,
    include: { supplier: { select: { name: true } } },
  });

  const fullName = `${person.firstName} ${person.lastName}`;

  const heroImage = (
    <UserAvatar
      name={fullName}
      size="xl"
      status={person.status === 'ACTIVE' ? 'online' : 'offline'}
      ringClassName="ring-4 ring-background"
    />
  );

  return (
    <Fragment>
      <UserHero
        name={fullName}
        image={heroImage}
        info={[
          ...(person.position || person.organizationalUnitId
            ? [{ label: person.position ?? person.organizationalUnitId ?? '', icon: 'briefcase' }]
            : []),
          ...(person.province || person.city
            ? [{ label: [person.city, person.province].filter(Boolean).join('، '), icon: 'geolocation' }]
            : []),
          ...(person.email ? [{ email: person.email, icon: 'sms' }] : []),
          ...(person.mobile ? [{ label: person.mobile, icon: 'phone' }] : []),
        ]}
      />

      <Container>
        <div className="flex items-center flex-wrap md:flex-nowrap lg:items-end justify-between border-b border-border gap-3 lg:gap-6 mb-5 lg:mb-10">
          <div className="flex items-stretch gap-5 lg:gap-7.5">
            <span className="flex items-center gap-1.5 pb-3 text-sm font-medium border-b-2 border-primary text-primary whitespace-nowrap">
              پروفایل
            </span>
          </div>
          <div className="flex items-center justify-end grow lg:grow-0 lg:pb-4 gap-2.5 mb-1.5 lg:mb-0">
            <Link href={`/dashboard/personnel/${id}/edit`}>
              <Button>ویرایش پروفایل</Button>
            </Link>
            <Link href="/dashboard/personnel">
              <Button variant="outline">بازگشت به لیست</Button>
            </Link>
          </div>
        </div>
      </Container>

      <Container>
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 lg:gap-7.5">
          <div className="col-span-1">
            <div className="grid gap-5 lg:gap-7.5">
              <AboutCard
                personnel={person as any}
                creditStatus={latestCredit?.status ?? null}
                monthlyLimit={latestCredit?.status === 'APPROVED' ? Number(latestCredit.monthlyLimit) : null}
                creditApprovedAt={latestCredit?.status === 'APPROVED' ? (latestCredit.approvedAt ?? null) : null}
              />
              <WorkExperienceCard personnel={person as any} />
            </div>
          </div>
          <div className="col-span-2">
            <div className="flex flex-col gap-5 lg:gap-7.5">
              {introductions.length > 0 && (
                <Card>
                  <CardHeader><CardTitle>معرفی‌نامه‌های فعال</CardTitle></CardHeader>
                  <CardContent className="space-y-3">
                    {introductions.map((item) => (
                      <div key={item.id} className="flex items-center justify-between gap-3 border-b border-border pb-3 last:border-0 last:pb-0">
                        <div className="space-y-1">
                          <Link href={`/dashboard/introductions/${item.id}`} className="text-sm font-medium hover:text-primary">
                            {item.introNumber}
                          </Link>
                          <p className="text-xs text-muted-foreground">{item.supplier.name}</p>
                        </div>
                        <Badge variant={introductionStatusVariants[item.status] ?? 'secondary'}>
                          {introductionStatusLabels[item.status] ?? item.status}
                        </Badge>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
              <CreditTableCard credits={credits as any} personnelId={id} />
            </div>
          </div>
        </div>
      </Container>
    </Fragment>
  );
}
