import { Badge, Card, CardContent, Container, Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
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
        </Toolbar>
      </Container>

      <Container>
        <Card>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b text-2xs text-muted-foreground">
                  <th className="px-4 py-3 text-start font-medium">عضو</th>
                  <th className="px-4 py-3 text-start font-medium">نقش</th>
                  <th className="px-4 py-3 text-start font-medium">امتیاز رشد</th>
                  <th className="px-4 py-3 text-start font-medium">باشگاه‌ها</th>
                  <th className="px-4 py-3 text-start font-medium">آخرین ورود</th>
                  <th className="px-4 py-3 text-start font-medium">وضعیت</th>
                </tr>
              </thead>
              <tbody>
                {members.map((member) => (
                  <tr key={member.userId} className="border-b last:border-0">
                    <td className="px-4 py-3">
                      <p className="font-medium text-foreground">{member.name}</p>
                      <p className="text-2xs text-muted-foreground" dir="ltr">{member.phone ?? '—'}</p>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{roleLabels[member.role] ?? member.role}</td>
                    <td className="px-4 py-3 font-semibold">{member.points}</td>
                    <td className="px-4 py-3">{member.clubs}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {member.lastLoginAt ? dateFormatter.format(new Date(member.lastLoginAt)) : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={member.active ? 'success' : 'outline'} className="text-2xs">
                        {member.active ? 'فعال' : 'غیرفعال'}
                      </Badge>
                    </td>
                  </tr>
                ))}
                {members.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-sm text-muted-foreground">
                      عضوی برای این سازمان ثبت نشده است.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </Container>
    </>
  )
}
