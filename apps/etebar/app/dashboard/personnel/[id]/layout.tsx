'use client';

// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/layout.tsx

import { Fragment, use, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useQuery } from '@tanstack/react-query';
import { Container } from '@atlas/ui';
import { Toolbar, ToolbarActions, ToolbarHeading } from '@atlas/ui';
import { Button } from '@atlas/ui';
import { Tabs, TabsList, TabsTrigger } from '@atlas/ui';
import { KeenIcon } from '@atlas/ui';
import { UserAvatar } from '@/components/ui/user-avatar';
import { UserHero } from '@atlas/ui';
import { PersonnelProvider } from './components/personnel-context';

type NavRoutes = Record<string, { title: string; icon: string; path: string }>;

export default function PersonnelLayout({
  params,
  children,
}: {
  params: Promise<{ id: string }>;
  children: React.ReactNode;
}) {
  const paramsResolved = use(params);
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();
  
  // Extract id from params or pathname (fallback for race conditions during navigation)
  const id = paramsResolved?.id || pathname.split('/').filter(Boolean)[2] || '';
  
  const [activeTab, setActiveTab] = useState<string>('');

  const navRoutes = useMemo<NavRoutes>(
    () => ({
      general: {
        title: 'پروفایل',
        icon: 'profile-circle',
        path: `/dashboard/personnel/${id}`,
      },
      credits: {
        title: 'اعتبارات',
        icon: 'wallet',
        path: `/dashboard/personnel/${id}/credits`,
      },
      introductions: {
        title: 'معرفی‌نامه‌ها',
        icon: 'document',
        path: `/dashboard/personnel/${id}/introductions`,
      },
      installments: {
        title: 'اقساط',
        icon: 'calendar',
        path: `/dashboard/personnel/${id}/installments`,
      },
      'purchase-requests': {
        title: 'خریدهای اعتباری',
        icon: 'shop',
        path: `/dashboard/personnel/${id}/purchase-requests`,
      },
      shares: {
        title: 'سهام',
        icon: 'dollar',
        path: `/dashboard/personnel/${id}/shares`,
      },
    }),
    [id]
  );

  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    const found = Object.keys(navRoutes).find((key) => pathname === navRoutes[key].path);
    setActiveTab(found ?? 'general');
  }

  const { data: personnel, isLoading } = useQuery({
    queryKey: ['personnel', id],
    queryFn: async () => {
      const response = await fetch(`/api/personnel/${id}`);
      if (response.status === 404) {
        router.push('/dashboard/personnel');
        return null;
      }
      if (!response.ok) {
        const { message } = await response.json();
        throw new Error(message);
      }
      const result = await response.json();
      return result.success ? result.data : null;
    },
    enabled: !!id,
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 10, // 10 minutes
    refetchOnWindowFocus: false,
    refetchOnMount: true,
  });

  if (!id || isLoading || !personnel) {
    return (
      <Container>
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      </Container>
    );
  }

  const fullName = `${personnel.firstName} ${personnel.lastName}`;

  const heroImage = (
    <UserAvatar
      name={fullName}
      size="xl"
      status={personnel.status === 'ACTIVE' ? 'online' : 'offline'}
      ringClassName="ring-4 ring-background"
    />
  );

  const badges = [
    ...(personnel.nationalCode ? [{ label: 'کد ملی', value: personnel.nationalCode }] : []),
    ...(personnel.personnelCode ? [{ label: 'کد پرسنلی', value: personnel.personnelCode }] : []),
  ];

  // تب سهام فقط برای نقش‌های غیر از پرسنل/فروشگاه و فقط اگر شخص سهامدار باشد نمایش داده می‌شود
  const canViewShares = !!session?.user?.role && !['PERSONNEL', 'SUPPLIER'].includes(session.user.role as string);
  const showSharesTab = canViewShares && (personnel.shareQuantity ?? 0) > 0;
  const visibleRoutes = Object.entries(navRoutes).filter(([key]) => key !== 'shares' || showSharesTab);

  return (
    <PersonnelProvider personnel={personnel}>
      <Fragment>
        <UserHero
          name={fullName}
          badges={badges}
          image={heroImage}
          info={[
            ...(personnel.position || personnel.organizationalUnitId
              ? [{ label: personnel.position ?? personnel.organizationalUnitId ?? '', icon: 'briefcase' }]
              : []),
            ...(personnel.province || personnel.city
              ? [{ label: [personnel.city, personnel.province].filter(Boolean).join('، '), icon: 'geolocation' }]
              : []),
            ...(personnel.email ? [{ email: personnel.email, icon: 'sms' }] : []),
            ...(personnel.mobile ? [{ label: personnel.mobile, icon: 'phone' }] : []),
          ]}
        />

        <Container>
          <Toolbar>
            <ToolbarHeading>
              <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value)}>
                <TabsList>
                  {visibleRoutes.map(([key, route]) => (
                    <TabsTrigger key={key} value={key} asChild>
                      <Link href={route.path}>
                        <KeenIcon icon={route.icon} className="me-1.5" />
                        {route.title}
                      </Link>
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            </ToolbarHeading>
            <ToolbarActions>
              <Link href={`/dashboard/personnel/${id}/edit`}>
                <Button variant="primary" size="sm">
                  <KeenIcon icon="notepad-edit" className="me-1.5" />
                  ویرایش
                </Button>
              </Link>
              <Link href="/dashboard/personnel">
                <Button variant="outline" size="sm">
                  <KeenIcon icon="arrow-right" className="me-1.5" />
                  بازگشت
                </Button>
              </Link>
            </ToolbarActions>
          </Toolbar>
        </Container>

        <Container>{children}</Container>
      </Fragment>
    </PersonnelProvider>
  );
}
