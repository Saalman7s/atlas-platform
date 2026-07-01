// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/ (pattern)
import { getServerSession } from 'next-auth';
import Link from 'next/link';
import { authOptions } from '@/lib/auth';
import { Container } from '@/components/common/container';
import { Toolbar, ToolbarHeading, ToolbarActions } from '@/components/layout/toolbar';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { getTenants } from './actions/tenant.actions';
import { toJalali } from '@atlas/persian-date';
import { TenantAddDialog } from './components/tenant-add-dialog';
import { TenantRowActions } from './components/tenant-row-actions';

export default async function TenantsPage() {
  const session = await getServerSession(authOptions);
  const isSuperAdmin = (session?.user as { role?: string })?.role === 'SUPER_ADMIN';
  const tenants = isSuperAdmin ? await getTenants() : [];

  return (
    <>
      <Toolbar>
        <ToolbarHeading title="مدیریت Tenantها" />
        <ToolbarActions>
          {isSuperAdmin && <TenantAddDialog />}
        </ToolbarActions>
      </Toolbar>

      <Container>
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-start text-xs text-muted-foreground">
                  <th className="px-5 py-3.5 text-start font-medium">نام</th>
                  <th className="px-5 py-3.5 text-start font-medium">Slug</th>
                  <th className="px-5 py-3.5 text-start font-medium">سفارشات</th>
                  <th className="px-5 py-3.5 text-start font-medium">وضعیت</th>
                  <th className="px-5 py-3.5 text-start font-medium">تاریخ</th>
                  <th className="px-5 py-3.5 text-start font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {tenants.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-muted-foreground">
                      {isSuperAdmin ? 'Tenant‌ای ثبت نشده.' : 'دسترسی محدود.'}
                    </td>
                  </tr>
                )}
                {tenants.map((t) => (
                  <tr key={t.id} className="border-b border-border last:border-0 hover:bg-accent/30">
                    <td className="px-5 py-3.5">
                      <Link
                        href={`/dashboard/tenants/${t.id}`}
                        className="font-medium text-foreground hover:text-primary"
                      >
                        {t.name}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-muted-foreground">{t.slug}</td>
                    <td className="px-5 py-3.5 text-muted-foreground">{t._count.orders}</td>
                    <td className="px-5 py-3.5">
                      <Badge variant={t.isActive ? 'success' : 'secondary'}>
                        {t.isActive ? 'فعال' : 'غیرفعال'}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-muted-foreground">
                      {toJalali(t.createdAt)}
                    </td>
                    <td className="px-5 py-3.5">
                      {isSuperAdmin && <TenantRowActions tenant={t} />}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </Container>
    </>
  );
}
