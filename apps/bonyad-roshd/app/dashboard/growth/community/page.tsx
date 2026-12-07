import Link from 'next/link'
import { Badge, Card, CardHeading, CardHeader, CardTable, CardTitle, CardToolbar, Container, Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { getGrowthScope } from '@/lib/roshdaneh/scope'
import { listCommunity } from '@/lib/roshdaneh/service'

export const metadata = { title: 'جامعهٔ رشدانه' }

const roleLabels: Record<string, string> = {
  SUPER_ADMIN: 'مدیر ارشد',
  ADMIN: 'مدیر',
  OPERATOR: 'کارشناس',
  PERSONNEL: 'پرسنل',
}

const dateFormatter = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'short' })

export default async function GrowthCommunityPage() {
  const { organizationId } = await getGrowthScope()
  const members = await listCommunity(organizationId)

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>جامعهٔ رشدانه</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              اعضای سازمان، نقش، امتیاز رشد و باشگاه‌های هر نفر.
            </p>
          </ToolbarHeading>
          <ToolbarActions>
            <Link href="/dashboard/growth/clubs" className="text-xs font-medium text-primary hover:underline">باشگاه‌ها</Link>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <Card>
          <CardHeader>
            <CardHeading>
              <CardTitle>اعضای جامعه</CardTitle>
            </CardHeading>
            <CardToolbar>
              <span className="text-xs text-muted-foreground">{members.length} عضو</span>
            </CardToolbar>
          </CardHeader>
          <CardTable>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-sm">
                <thead className="border-b border-border text-xs text-muted-foreground">
                  <tr>
                    <th className="px-5 py-3.5 text-start font-medium">عضو</th>
                    <th className="px-5 py-3.5 text-start font-medium">نقش</th>
                    <th className="px-5 py-3.5 text-start font-medium">امتیاز رشد</th>
                    <th className="px-5 py-3.5 text-start font-medium">باشگاه‌ها</th>
                    <th className="px-5 py-3.5 text-start font-medium">آخرین ورود</th>
                    <th className="px-5 py-3.5 text-start font-medium">وضعیت</th>
                  </tr>
                </thead>
                <tbody>
                  {members.map((member) => (
                    <tr key={member.userId} className="border-b border-border last:border-0">
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-foreground">{member.name}</p>
                        <p className="text-xs text-muted-foreground" dir="ltr">{member.phone ?? '—'}</p>
                      </td>
                      <td className="px-5 py-3.5 text-muted-foreground">{roleLabels[member.role] ?? member.role}</td>
                      <td className="px-5 py-3.5 font-semibold">{member.points}</td>
                      <td className="px-5 py-3.5">{member.clubs}</td>
                      <td className="px-5 py-3.5 text-muted-foreground">
                        {member.lastLoginAt ? dateFormatter.format(new Date(member.lastLoginAt)) : '—'}
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge variant={member.active ? 'success' : 'outline'}>
                          {member.active ? 'فعال' : 'غیرفعال'}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                  {members.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-5 py-8 text-center text-sm text-muted-foreground">
                        عضوی برای این سازمان ثبت نشده است.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardTable>
        </Card>
      </Container>
    </>
  )
}
