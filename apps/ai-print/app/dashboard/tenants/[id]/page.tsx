// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/ (pattern)
import { notFound, redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { Container } from '@/components/common/container';
import { Toolbar, ToolbarHeading, ToolbarActions } from '@/components/layout/toolbar';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardHeader, CardHeading } from '@/components/ui/card';
import { TenantInfoTab } from './components/tenant-info-tab';
import { ProviderKeysTab } from './components/provider-keys-tab';

interface Props {
  params: Promise<{ id: string }>;
}

export default async function TenantDetailPage({ params }: Props) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if ((session?.user as { role?: string })?.role !== 'SUPER_ADMIN') redirect('/dashboard');

  const tenant = await db.tenant.findUnique({
    where: { id },
    include: { providerConfigs: { orderBy: { provider: 'asc' } }, _count: { select: { orders: true } } },
  });
  if (!tenant) notFound();

  return (
    <>
      <Toolbar>
        <ToolbarHeading title={tenant.name} />
        <ToolbarActions>
          <Badge variant={tenant.isActive ? 'success' : 'secondary'}>
            {tenant.isActive ? 'فعال' : 'غیرفعال'}
          </Badge>
        </ToolbarActions>
      </Toolbar>

      <Container>
        <Tabs defaultValue="info">
          <TabsList className="mb-5">
            <TabsTrigger value="info">اطلاعات پایه</TabsTrigger>
            <TabsTrigger value="providers">کلیدهای AI Provider</TabsTrigger>
          </TabsList>

          <TabsContent value="info">
            <TenantInfoTab tenant={tenant} />
          </TabsContent>

          <TabsContent value="providers">
            <ProviderKeysTab
              tenantId={tenant.id}
              configs={tenant.providerConfigs}
            />
          </TabsContent>
        </Tabs>
      </Container>
    </>
  );
}
