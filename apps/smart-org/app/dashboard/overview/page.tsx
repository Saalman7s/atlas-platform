// Source (شکل صفحه): `PageShell` + `StatTile` ی
// `packages/core/ui/components/common/page-shell.tsx` — همان الگوی
// «Container + Toolbar» ی مترونیک که هر صفحه‌ی این پلتفرم از آن می‌آید
// (قاعده‌ی ۰ در docs/core/AGENT_TEMPLATE.md). هیچ Toolbar/کارت KPI ی دست‌ساز.
//
// ⚠️ قاعده‌ی این صفحه: **فقط عدد واقعی.** هیچ KPI ی نمایشی، هیچ نمودار با
// داده‌ی ساختگی، هیچ «۱۲٪ رشد». هر عددی که این‌جا است یک `count` روی
// `smart_org_db` است و هر چیزی که مدلش هنوز نیست، نیست — نه یک عدد باورپذیر.
// حالت خالی (صفر گفتگو، یک عضو) طراحی شده و وضعیت درست این اپ در فاز ۰ است.
import Link from 'next/link'
import { Button, Card, CardContent, CardHeader, CardHeading, CardTitle, KeenIcon, PageShell, StatTile } from '@atlas/ui'
import { toJalali, toJalaliDateTime } from '@atlas/persian-date'
import { requireAuth } from '@/lib/current-user'
import { db } from '@/lib/db'
import { scopeFor } from '@/lib/console/auth'
import { ClaudeUsageCard } from './_components/claude-usage-card'

export const metadata = { title: 'داشبورد' }
// سشن و شمارش‌ها هر دو per-request اند.
export const dynamic = 'force-dynamic'

const WORKSPACE_KIND_LABELS: Record<string, string> = {
  PERSONAL: 'کارگاه شخصی',
  ORGANIZATION: 'سازمان',
}

const DEPLOYMENT_LABELS: Record<string, string> = {
  SAAS: 'ابری',
  ON_PREMISE: 'نصب روی سرور خودِ سازمان',
}

const fa = new Intl.NumberFormat('fa-IR')

/** همان گیت «OWNER محیط کاری یا PlatformAdmin» ی `lib/console/auth`
 * (`scopeFor` — کارت ۶۶)، نه قاعده‌ی تازه: کارت SMO-M38/2 به‌جای
 * `isPlatformAdmin` تنها، همین را می‌خواهد تا OWNER (مثل سعید، با
 * workspaceId) هم کارت را ببیند، نه فقط حساب‌های مدیریت پلتفرم.
 * `linuxUser: null` چون شاخه‌ی `'own'` (عضو ایستگاه‌دار غیر OWNER) اینجا
 * عمداً رد می‌شود — این کارت مصرف حساب‌های Claude است، نه دامنه‌ی کنسول. */
function canSeeClaudeUsage(user: { role?: string; isPlatformAdmin: boolean }): boolean {
  const scope = scopeFor({ role: user.role ?? 'MEMBER', isPlatformAdmin: user.isPlatformAdmin, linuxUser: null })
  return scope?.kind === 'all'
}

export default async function OverviewPage() {
  const user = await requireAuth()

  // کاربر مدیریت پلتفرم عضو هیچ محیط کاری نیست (lib/auth.ts) — برای او هیچ
  // شمارشی معنا ندارد، پس به‌جای صفرِ گمراه‌کننده یک پیام صریح می‌گیرد.
  if (!user.workspaceId) {
    return (
      <PageShell
        title="داشبورد"
        description={`${user.name} خوش آمدید`}
      >
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <KeenIcon icon="information-2" className="text-3xl text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">
              حساب شما عضو هیچ محیط کاری نیست
            </p>
            <p className="max-w-md text-xs text-muted-foreground">
              این داشبورد آمار یک محیط کاری را نشان می‌دهد. حساب‌های مدیریت پلتفرم
              عضویتی ندارند، پس عددی برای نمایش وجود ندارد.
            </p>
          </CardContent>
        </Card>
        {/* SMO-M38 card ۱/۲: سقف مصرف حساب‌های Claude — همان گیت OWNER/PlatformAdmin
            ی کنسول (`canSeeClaudeUsage` بالا). */}
        {canSeeClaudeUsage(user) && <ClaudeUsageCard />}
      </PageShell>
    )
  }

  const workspaceId = user.workspaceId

  // یک رفت‌وبرگشت به پایگاه‌داده برای همه‌ی شمارش‌ها، نه شش تا پشت سر هم.
  const [workspace, membership, activeMembers, myConversations, myMessages, lastConversation] =
    await Promise.all([
      db.workspace.findUnique({
        where: { id: workspaceId },
        select: { name: true, slug: true, kind: true, deploymentKind: true, createdAt: true },
      }),
      user.membershipId
        ? db.membership.findUnique({
            where: { id: user.membershipId },
            select: { jobTitle: true, staffCode: true, joinedAt: true },
          })
        : null,
      db.membership.count({ where: { workspaceId, isActive: true } }),
      // چ‌ت۲: گفتگو فقط برای صاحبش دیده می‌شود، پس «گفتگوهای من» است نه
      // «گفتگوهای محیط کاری» — عددی که کاربر نمی‌تواند بازش کند، عدد نیست.
      db.chatConversation.count({
        where: { workspaceId, ownerUserId: user.id, archivedAt: null },
      }),
      db.chatMessage.count({
        where: { conversation: { workspaceId, ownerUserId: user.id } },
      }),
      db.chatConversation.findFirst({
        where: { workspaceId, ownerUserId: user.id, archivedAt: null },
        orderBy: { updatedAt: 'desc' },
        select: { id: true, title: true, updatedAt: true },
      }),
    ])

  return (
    <PageShell
      title="داشبورد"
      description={workspace ? `محیط کاری «${workspace.name}»` : undefined}
      actions={
        <Button asChild variant="primary">
          <Link href="/dashboard/chat">
            <KeenIcon icon="message-text-2" className="text-base" />
            گفتگوی تازه
          </Link>
        </Button>
      }
    >
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <StatTile
          label="اعضای فعال"
          value={fa.format(activeMembers)}
          hint="عضویت‌های فعال این محیط کاری"
        />
        <StatTile
          label="گفتگوهای من"
          value={fa.format(myConversations)}
          hint="گفتگوهای بایگانی‌نشده‌ی خودِ شما"
        />
        <StatTile
          label="پیام‌های من"
          value={fa.format(myMessages)}
          hint="مجموع پیام‌های فرستاده و دریافت‌شده"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* محیط کاری — همه از جدول Workspace */}
        <Card>
          <CardHeader>
            <CardHeading>
              <CardTitle>محیط کاری</CardTitle>
            </CardHeading>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {workspace ? (
              <dl className="space-y-3">
                <Row label="نام" value={workspace.name} />
                <Row label="شناسه" value={workspace.slug} dir="ltr" />
                <Row
                  label="گونه"
                  value={WORKSPACE_KIND_LABELS[workspace.kind] ?? workspace.kind}
                />
                <Row
                  label="نوع استقرار"
                  value={DEPLOYMENT_LABELS[workspace.deploymentKind] ?? workspace.deploymentKind}
                />
                <Row label="تاریخ ایجاد" value={toJalali(workspace.createdAt)} />
              </dl>
            ) : (
              <p className="text-muted-foreground">محیط کاری این حساب یافت نشد.</p>
            )}
          </CardContent>
        </Card>

        {/* عضویت خودِ کاربر — همه از جدول Membership */}
        <Card>
          <CardHeader>
            <CardHeading>
              <CardTitle>عضویت شما</CardTitle>
            </CardHeading>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <dl className="space-y-3">
              <Row label="نام" value={user.name} />
              <Row label="موبایل" value={user.mobile} dir="ltr" />
              {membership?.jobTitle && <Row label="عنوان شغلی" value={membership.jobTitle} />}
              {membership?.staffCode && (
                <Row label="کد پرسنلی" value={membership.staffCode} dir="ltr" />
              )}
              {membership?.joinedAt && (
                <Row label="تاریخ عضویت" value={toJalali(membership.joinedAt)} />
              )}
            </dl>
            <div className="pt-1">
              <Button asChild variant="outline" size="sm">
                <Link href="/dashboard/users">
                  <KeenIcon icon="users" className="text-base" />
                  کاربران محیط کاری
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* SMO-M38 card ۱/۲: سقف مصرف حساب‌های Claude — همان گیت OWNER/PlatformAdmin
          ی کنسول (`canSeeClaudeUsage` بالا)، نه یک کارت برای همه‌ی اعضا. */}
      {canSeeClaudeUsage(user) && <ClaudeUsageCard />}

      {/* آخرین گفتگو — حالت خالی واقعی است، نه یک ردیف نمونه */}
      <Card>
        <CardHeader>
          <CardHeading>
            <CardTitle>آخرین گفتگوی شما</CardTitle>
          </CardHeading>
        </CardHeader>
        <CardContent>
          {lastConversation ? (
            <Link
              href="/dashboard/chat"
              className="flex items-center justify-between gap-3 rounded-lg border border-border p-4 hover:border-primary"
            >
              <span className="min-w-0">
                <span dir="auto" className="block truncate text-sm font-medium text-foreground">
                  {lastConversation.title || 'گفتگوی بی‌عنوان'}
                </span>
                <span className="mt-1 block text-xs text-muted-foreground">
                  آخرین تغییر: {toJalaliDateTime(lastConversation.updatedAt)}
                </span>
              </span>
              <KeenIcon icon="arrow-left" className="shrink-0 text-base text-muted-foreground" />
            </Link>
          ) : (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <KeenIcon icon="message-text-2" className="text-3xl text-muted-foreground" />
              <p className="text-sm font-medium text-foreground">هنوز گفتگویی نساخته‌اید</p>
              <Button asChild variant="primary" size="sm">
                <Link href="/dashboard/chat">شروع گفتگو</Link>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </PageShell>
  )
}

function Row({ label, value, dir }: { label: string; value: string; dir?: 'ltr' | 'rtl' }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd dir={dir} className="min-w-0 break-words text-end font-medium text-foreground">
        {value}
      </dd>
    </div>
  )
}
