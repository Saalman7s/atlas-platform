'use client';

import { Fragment } from 'react';
import Link from 'next/link';
import { Plus, Globe } from 'lucide-react';
import { useSites } from '@/hooks/useAPI';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent } from '@/components/ui/card';
import { Toaster } from '@/components/ui/sonner';
import { Container } from '@/components/common/container';
import {
  Toolbar,
  ToolbarActions,
  ToolbarHeading,
} from '@/layouts/main/components/toolbar';
import { SiteCard, type SiteCardData } from '@/components/sites/site-card';

function SiteCardSkeleton() {
  return (
    <Card>
      <div className="p-6 pb-3 space-y-3">
        <div className="flex justify-between items-start">
          <div className="space-y-1.5 flex-1">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-3 w-24" />
          </div>
          <Skeleton className="h-6 w-16 rounded-md" />
        </div>
      </div>
      <div className="px-6 pb-6 space-y-3">
        <Skeleton className="h-3 w-36" />
        <div className="flex gap-1.5">
          <Skeleton className="h-8 flex-1" />
          <Skeleton className="h-8 flex-1" />
          <Skeleton className="h-8 flex-1" />
          <Skeleton className="h-8 w-8" />
        </div>
      </div>
    </Card>
  );
}

export default function SitesPage() {
  const { data: sitesData, isLoading, error } = useSites();

  const sites: SiteCardData[] = sitesData?.sites || [];
  const users: Array<{ id: string; name: string; email: string }> = sitesData?.users || [];
  const isAdmin = Boolean(sitesData?.isAdmin);

  return (
    <Fragment>
      <Toaster />
      <Container>
        <Toolbar>
          <ToolbarHeading
            title="سایت‌ها"
            description="مدیریت تمام سایت‌های وردپرس شما"
          />
          <ToolbarActions>
            <Link href="#">
              <Button className="gap-2" disabled={true}>
                <Plus className="w-4 h-4" />
                ساخت سایت جدید
              </Button>
            </Link>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <SiteCardSkeleton key={i} />
            ))}
          </div>
        ) : error ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16 text-center">
              <p className="text-destructive mb-2">خطا در بارگذاری سایت‌ها</p>
              <p className="text-sm text-muted-foreground">لطفاً صفحه را رفرش کنید</p>
            </CardContent>
          </Card>
        ) : sites.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16 text-center gap-4">
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                <Globe className="w-8 h-8 text-muted-foreground" />
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-lg">هنوز سایتی نساختید</p>
                <p className="text-sm text-muted-foreground">
                  اولین سایت وردپرس خود را بسازید و شروع کنید
                </p>
              </div>
              <Link href="#">
                <Button className="gap-2"
                disabled={true}>
                  <Plus className="w-4 h-4" />
                  ساخت اولین سایت
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sites.map((site) => (
              <SiteCard
                key={site.id}
                site={site}
                users={users}
                canAssign={isAdmin}
              />
            ))}
          </div>
        )}
      </Container>
    </Fragment>
  );
}
