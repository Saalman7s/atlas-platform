// Source (شکل صفحه): `apps/smart-org/app/dashboard/overview/page.tsx` — همان اسکلت:
// `PageShell` + `Card`/`CardHeader`/`CardHeading`/`CardTitle`/`CardContent` + `KeenIcon` + `StatTile`
// از `@atlas/ui`، `requireAuth()` از `@/lib/current-user`، `db` از `@/lib/db`،
// `export const dynamic = 'force-dynamic'`، `export const metadata`،
// شاخه‌ی «حساب شما عضو هیچ محیط کاری نیست».
//
// ⚠️ قاعده‌ی این صفحه: **فقط عدد واقعی.** هیچ KPI ی نمایشی،
// هیچ نمودار با داده‌ی ساختگی. هر عددی یک `count` روی `smart_org_db` است.
// حالت خالی (بدون عضو) طراحی شده و وضعیت معتبر است.
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardHeading,
  CardTitle,
  KeenIcon,
  PageShell,
  StatTile,
} from '@atlas/ui'
import { requireAuth } from '@/lib/current-user'
import { db } from '@/lib/db'
import { ORG_UNIT_LABELS, WORKSPACE_ROLE_LABELS } from './_strings'

export const metadata = { title: 'چارت سازمانی' }
// داده‌ی عضویت per-request است — cache ممنوع.
export const dynamic = 'force-dynamic'

export default async function OrgChartPage() {
  const user = await requireAuth()

  // کاربر مدیریت پلتفرم عضو هیچ محیط کاری نیست (lib/auth.ts) — برای او هیچ
  // چارتی معنا ندارد، پس به‌جای جدول خالی یک پیام صریح می‌گیرد.
  if (!user.workspaceId) {
    return (
      <PageShell title="چارت سازمانی" description="ساختار واحدهای سازمان">
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <KeenIcon icon="information-2" className="text-3xl text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">
              حساب شما عضو هیچ محیط کاری نیست
            </p>
            <p className="max-w-md text-xs text-muted-foreground">
              این صفحه ساختار واحدهای یک محیط کاری را نشان می‌دهد. حساب‌های مدیریت
              پلتفرم عضویتی ندارند، پس چارتی برای نمایش وجود ندارد.
            </p>
          </CardContent>
        </Card>
      </PageShell>
    )
  }

  const workspaceId = user.workspaceId

  // یک کوئری — همه‌ی اعضای فعال با واحدهایشان، ترتیب بر اساس کد پرسنلی.
  const members = await db.membership.findMany({
    where: { workspaceId, isActive: true },
    select: {
      role: true,
      jobTitle: true,
      staffCode: true,
      user: { select: { fullName: true, mobile: true } },
      units: { select: { unit: true, isLead: true } },
    },
    orderBy: { staffCode: 'asc' },
  })

  // --- محاسبه‌ی KPI ها ---
  const totalMembers = members.length

  // واحدهایی که حداقل یک عضو دارند
  const populatedUnits = new Set<string>()
  let totalLeads = 0
  for (const m of members) {
    for (const u of m.units) {
      populatedUnits.add(u.unit)
      if (u.isLead) totalLeads++
    }
  }

  // --- گروه‌بندی اعضا به ازای هر واحد ---
  type MemberRow = {
    fullName: string
    mobile: string
    jobTitle: string | null
    staffCode: string | null
    role: string
    isLead: boolean
  }
  const unitMap = new Map<string, MemberRow[]>()

  for (const m of members) {
    for (const u of m.units) {
      const list = unitMap.get(u.unit) ?? []
      list.push({
        fullName: m.user.fullName ?? '',
        mobile: m.user.mobile,
        jobTitle: m.jobTitle,
        staffCode: m.staffCode,
        role: m.role,
        isLead: u.isLead,
      })
      unitMap.set(u.unit, list)
    }
  }

  // مسئول هر واحد اول — بقیه به ترتیب staffCode (که از کوئری اصلی آمده)
  for (const list of unitMap.values()) {
    list.sort((a, b) => {
      if (a.isLead && !b.isLead) return -1
      if (!a.isLead && b.isLead) return 1
      return 0
    })
  }

  const fa = new Intl.NumberFormat('fa-IR')

  return (
    <PageShell title="چارت سازمانی" description="ساختار واحدهای سازمان">
      {/* StatTile سه‌تایی بالا — فقط عدد واقعی */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <StatTile
          label="اعضای فعال"
          value={fa.format(totalMembers)}
          hint="تعداد اعضای فعال این محیط کاری"
        />
        <StatTile
          label="واحدهای دارای عضو"
          value={fa.format(populatedUnits.size)}
          hint="واحدهایی که حداقل یک عضو فعال دارند"
        />
        <StatTile
          label="مدیران واحد"
          value={fa.format(totalLeads)}
          hint="تعداد افرادی که مسئول واحد هستند (isLead)"
        />
      </div>

      {totalMembers === 0 ? (
        // حالت خالی واقعی — هیچ عضوی در محیط کاری نیست
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <KeenIcon icon="people" className="text-3xl text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">
              هنوز عضوی در این محیط کاری ثبت نشده است
            </p>
            <p className="max-w-md text-xs text-muted-foreground">
              پس از افزودن اعضا، چارت سازمانی این‌جا نمایش داده می‌شود.
            </p>
          </CardContent>
        </Card>
      ) : (
        // یک کارت به ازای هر واحدِ دارای عضو — واحد بی‌عضو رندر نمی‌شود
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[...unitMap.entries()].map(([unit, list]) => (
            <Card key={unit}>
              <CardHeader>
                <CardHeading>
                  <CardTitle>{ORG_UNIT_LABELS[unit] ?? unit}</CardTitle>
                </CardHeading>
              </CardHeader>
              <CardContent className="space-y-3">
                {list.map((member, idx) => (
                  <div
                    key={`${unit}-${member.staffCode ?? idx}`}
                    className="flex min-w-0 items-start justify-between gap-2 text-sm"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-foreground">{member.fullName}</p>
                      {member.jobTitle && (
                        <p className="truncate text-xs text-muted-foreground">{member.jobTitle}</p>
                      )}
                      {member.staffCode && (
                        <p dir="ltr" className="truncate text-xs text-muted-foreground">
                          {member.staffCode}
                        </p>
                      )}
                      <p dir="ltr" className="truncate text-xs text-muted-foreground">
                        {member.mobile}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      {member.isLead && (
                        <Badge variant="primary" size="sm">
                          مسئول واحد
                        </Badge>
                      )}
                      <Badge variant="outline" size="sm">
                        {WORKSPACE_ROLE_LABELS[member.role] ?? member.role}
                      </Badge>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </PageShell>
  )
}
