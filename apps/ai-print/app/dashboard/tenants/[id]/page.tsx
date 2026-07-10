// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/ (pattern)
import { notFound, redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { Container } from '@atlas/ui';
import { Toolbar, ToolbarHeading, ToolbarActions } from '@/components/layout/toolbar';
import { Badge } from '@atlas/ui';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@atlas/ui';
import { Card, CardHeader, CardHeading } from '@atlas/ui';
import { TenantInfoTab } from './components/tenant-info-tab';
import { ProviderKeysTab } from './components/provider-keys-tab';
import { getTenant } from '../actions/tenant.actions';

interface Props {
  params: Promise<{ id: string }>;
}

export default async function TenantDetailPage({ params }: Props) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if ((session?.user as { role?: string })?.role !== 'SUPER_ADMIN') redirect('/dashboard');

  const tenant = await getTenant(id).catch(() => null);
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
