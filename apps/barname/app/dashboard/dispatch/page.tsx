// Source: apps/etebar/app/dashboard/suppliers/page.tsx:11-48 — plain CRUD list page, gated by dispatch flag
import { Suspense } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import { FEATURES } from '@/config/features'
import { Button, FeatureNotEnabledNotice, KeenIcon, Skeleton, Container, Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'
import { DispatchTable } from './_components/dispatch-table'
import type { Role } from '@prisma/barname-client'

export default async function DispatchPage() {
  // بند ۲-۱: امکان ساخته‌شده ولی خاموش — 404 نه 403 تا وجود آن تأیید نشود
  if (!FEATURES.dispatch) notFound()

  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')
  if ((session.user.role as Role) !== 'SYSTEM_ADMIN') redirect('/dashboard')

  return (
    <>
      {/* پیوست ۱، بند ۲-۱: امکان ساخته‌شده ولی برای این تنانت فعال نشده — card 19 */}
      <Container>
        {/* متن prop است و در اپ می‌ماند: این صفحه سروری است و هر ترجمه‌ی سمت کلاینت
            mismatch ی hydration می‌دهد (قانون ۱۳ + کارت ۲۹). */}
        <FeatureNotEnabledNotice className="mt-4">
          این امکان در پلن شما ساخته شده ولی برای شما فعال نشده است؛ فعال‌سازی بعدی بی‌هزینه است (پیوست ۱، بند ۲-۱).
        </FeatureNotEnabledNotice>
      </Container>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>ثبت اعزام</ToolbarTitle>
            <p className="text-sm text-muted-foreground">مدیریت سفرهای حمل بار</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Link href="/dashboard/dispatch/new">
              <Button variant="primary" size="sm">
                <KeenIcon icon="plus" className="me-2" />
                اعزام جدید
              </Button>
            </Link>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
          <Suspense
            fallback={
              <div className="space-y-3 p-4">
                {Array.from({ length: 8 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            }
          >
            <DispatchTable />
          </Suspense>
        </div>
      </Container>
    </>
  )
}
