import { Fragment } from 'react';
import Link from 'next/link';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/current-user';
import { redirect, notFound } from 'next/navigation';
import { Container } from '@/components/common/container';
import { UserHero } from '@/components/common/user-hero';
import { Button } from '@/components/ui/button';
import { AboutCard } from './_components/about-card';
import { WorkExperienceCard } from './_components/work-experience-card';
import { CreditTableCard } from './_components/credit-table-card';

export default async function PersonnelProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAuth().catch(() => null);
  if (!user) redirect('/login');

  const { id } = await params;
  const where = user.role === 'SUPER_ADMIN' ? { id } : { id, organizationId: user.organizationId ?? '' };
  const person = await db.personnel.findFirst({ where });
  if (!person) notFound();

  const credits = await db.creditRequest.findMany({
    where: { personnelId: id },
    orderBy: { createdAt: 'desc' },
    take: 5,
    include: { supplier: { select: { name: true } } },
  });

  const initials = `${person.firstName?.[0] ?? ''}${person.lastName?.[0] ?? ''}`;
  const fullName = `${person.firstName} ${person.lastName}`;

  const heroImage = (
    <div className="relative">
      <div className="size-[100px] rounded-full bg-primary/10 flex items-center justify-center text-primary text-3xl font-bold ring-4 ring-background">
        {initials}
      </div>
      <span className={`absolute bottom-1 end-1 size-3.5 rounded-full ring-2 ring-white ${person.status === 'ACTIVE' ? 'bg-green-500' : 'bg-gray-400'}`} />
    </div>
  );

  return (
    <Fragment>
      <UserHero
        name={fullName}
        image={heroImage}
        info={[
          ...(person.position || person.department
            ? [{ label: person.position ?? person.department ?? '', icon: 'briefcase' }]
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
              <AboutCard personnel={person as any} />
              <WorkExperienceCard personnel={person as any} />
            </div>
          </div>
          <div className="col-span-2">
            <div className="flex flex-col gap-5 lg:gap-7.5">
              <CreditTableCard credits={credits as any} personnelId={id} />
            </div>
          </div>
        </div>
      </Container>
    </Fragment>
  );
}
