// Source: vendor/metronic/metronic-tailwind-react-concepts/app/crm/notes/
// {page.tsx,page-header.tsx} — صفحه = سرآیند با دکمه‌ی «تازه» + فهرست.
//
// drift های عمدی از مترونیک (مرجع: docs/core/AGENT_TEMPLATE.md):
//  • `ContentHeader`/`Content` ی layout ی CRM ی concepts در این اپ وجود ندارد
//    (هیچ اپی آن layout را ندارد) ⇒ `PageShell` ی `@atlas/ui`، همان قاعده‌ی ۰
//    که `dashboard/projects/page.tsx` هم رویش است. دکمه‌ی «جلسه‌ی تازه» از
//    `ContentHeader` به `actions` ی `PageShell` رفت.
//  • تب‌های Today/Week/Archive و بلوک «Favorites» ی مترونیک این‌جا داده‌ای
//    ندارند (جلسه «علاقه‌مندی» ندارد و فیلتر زمانی کار ستون «وضعیت» است)
//    ⇒ به‌جای حذف، به‌صورت TODO در `_components/meetings-table.tsx` کنار
//    ListToolbar کامنت شده‌اند (قاعده‌ی ۲).
//  • داده: mockNotes ی مترونیک ⇒ `listVisibleMeetings` (همان قاعده‌ی دسترسی
//    §۵ که `GET /api/meetings` دارد — این‌جا دوباره نوشته نشده، همان تابع
//    صدا زده می‌شود). صفحه `force-dynamic` است، پس fetch ی سمت مرورگر برای
//    اولین نقاشی لازم نیست؛ `/api/meetings` برای کلاینت‌های دیگر می‌ماند.
import { Card, CardContent, KeenIcon, PageShell } from '@atlas/ui'
import { requireAuth } from '@/lib/current-user'
import { db } from '@/lib/db'
import { listVisibleMeetings } from '@/lib/meetings/meetings'
import { MeetingsTable } from './_components/meetings-table'
import { NewMeetingButton } from './_components/new-meeting-button'
import { toMeetingRow } from './_serialize'
import type { MemberOption } from './_types'

export const metadata = { title: 'جلسه‌ها و کلاس‌ها' }
// داده‌ی per-request (دسترسی §۵ به عضویت کاربر بسته است) — cache ممنوع،
// مثل بقیه‌ی صفحه‌های این اپ.
export const dynamic = 'force-dynamic'

const TITLE = 'جلسه‌ها و کلاس‌ها'
const DESCRIPTION = 'دستیار زنده‌ی جلسه و کلاس — متن، سؤال پیشنهادی و یادداشت'

export default async function MeetingsPage() {
  const user = await requireAuth()

  // حساب مدیریت پلتفرم عضو هیچ محیط کاری نیست (lib/auth.ts) ⇒ نه جلسه‌ای
  // دارد و نه می‌تواند بسازد؛ همان پیام صریح `dashboard/org-chart`.
  if (!user.workspaceId || !user.membershipId) {
    return (
      <PageShell title={TITLE} description={DESCRIPTION}>
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <KeenIcon icon="information-2" className="text-3xl text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">حساب شما عضو هیچ محیط کاری نیست</p>
            <p className="max-w-md text-xs text-muted-foreground">
              جلسه و کلاس به محیط کاری و فهرست حاضران آن بسته است. حساب‌های مدیریت پلتفرم عضویتی
              ندارند، پس جلسه‌ای برای نمایش یا ساخت وجود ندارد.
            </p>
          </CardContent>
        </Card>
      </PageShell>
    )
  }

  const workspaceId = user.workspaceId

  const [meetings, members] = await Promise.all([
    listVisibleMeetings(user),
    // حاضران از اعضای فعال همین محیط کاری انتخاب می‌شوند. عمداً سمت سرور و
    // بی route ی تازه: `GET /api/users` فقط OWNER/ADMIN را می‌پذیرد، و یک
    // عضو معمولی هم باید بتواند جلسه بسازد (قاعده‌ی §۵ «حاضران + دبیر +
    // OWNER»، نه «ادمین»).
    db.membership.findMany({
      where: { workspaceId, isActive: true },
      select: { id: true, jobTitle: true, user: { select: { fullName: true } } },
      orderBy: { joinedAt: 'asc' },
    }),
  ])

  const memberOptions: MemberOption[] = members.map((m) => ({
    membershipId: m.id,
    fullName: m.user.fullName,
    jobTitle: m.jobTitle,
  }))

  return (
    <PageShell
      title={TITLE}
      description={DESCRIPTION}
      actions={<NewMeetingButton members={memberOptions} currentMembershipId={user.membershipId} />}
    >
      <MeetingsTable rows={meetings.map(toMeetingRow)} />
    </PageShell>
  )
}
