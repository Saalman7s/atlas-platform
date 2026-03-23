import { db } from '@/lib/db'
import { requireAuth } from '@/lib/current-user'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'

const empTypeLabel: Record<string, string> = {
  PERMANENT: 'رسمی', CONTRACT: 'قراردادی', PART_TIME: 'پاره‌وقت', INTERN: 'کارآموز',
}
const genderLabel: Record<string, string> = { MALE: 'مرد', FEMALE: 'زن' }

function fmt(n: number | string | null) {
  if (!n) return '—'
  return new Intl.NumberFormat('fa-IR').format(Number(n))
}

function InfoRow({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex justify-between py-2.5 border-b border-border last:border-0 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-end">{value || '—'}</span>
    </div>
  )
}

export default async function PersonnelDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAuth().catch(() => null)
  if (!user) redirect('/login')
  const orgId = user.organizationId
  if (!orgId) redirect('/login')

  const { id } = await params
  const personBase = await db.personnel.findFirst({
    where: { id, organizationId: orgId },
  })
  if (!personBase) notFound()
  const creditRequests = await db.creditRequest.findMany({
    where: { personnelId: id, organizationId: orgId },
    orderBy: { createdAt: 'desc' }, take: 5,
    include: { supplier: { select: { name: true } } },
  })
  const person = personBase

  const initials = `${person.firstName?.[0] ?? ''}${person.lastName?.[0] ?? ''}`
  const colors = ['bg-primary', 'bg-success', 'bg-warning', 'bg-info', 'bg-danger']
  const colorIdx = person.firstName.charCodeAt(0) % colors.length
  const avatarColor = colors[colorIdx]

  const isActive = person.status === 'ACTIVE'

  return (
    <Container>
      <Toolbar>
        <ToolbarHeading>
          <ToolbarTitle>پروفایل پرسنل</ToolbarTitle>
          <p className="text-sm text-muted-foreground">{person.firstName} {person.lastName}</p>
        </ToolbarHeading>
        <ToolbarActions>
          <Link href={`/dashboard/personnel/${id}/edit`}><Button variant="outline" size="sm"><KeenIcon icon="pencil" className="me-1.5" />ویرایش</Button></Link>
          <Link href="/dashboard/personnel"><Button variant="outline" size="sm"><KeenIcon icon="arrow-right" className="me-1.5" />بازگشت</Button></Link>
        </ToolbarActions>
      </Toolbar>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-1 space-y-5">
          <div className="card p-6 flex flex-col items-center text-center gap-3">
            <div className={`w-20 h-20 rounded-full ${avatarColor} flex items-center justify-center text-white text-2xl font-bold`}>{initials}</div>
            <div>
              <h2 className="text-lg font-bold">{person.firstName} {person.lastName}</h2>
              <p className="text-sm text-muted-foreground">{person.position || person.department || 'پرسنل'}</p>
            </div>
            <Badge variant={isActive ? 'success' : 'secondary'}>{isActive ? 'فعال' : 'غیرفعال'}</Badge>
            <div className="w-full pt-3 border-t border-border space-y-2 text-sm">
              {person.mobile && <div className="flex items-center justify-center gap-2 text-muted-foreground"><KeenIcon icon="phone" className="text-base" />{person.mobile}</div>}
              {person.email && <div className="flex items-center justify-center gap-2 text-muted-foreground"><KeenIcon icon="sms" className="text-base" />{person.email}</div>}
            </div>
          </div>
          <div className="card p-5">
            <h3 className="font-semibold mb-3 text-sm">سقف اعتبار ماهانه</h3>
            <div className="text-2xl font-bold text-primary">{fmt(person.monthlyLimit as unknown as number)}<span className="text-sm font-normal text-muted-foreground mr-1">ریال</span></div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-5">
          <div className="card p-5">
            <h3 className="font-semibold mb-3">اطلاعات شخصی</h3>
            <InfoRow label="کد پرسنلی" value={person.personnelCode} />
            <InfoRow label="کد ملی" value={person.nationalCode} />
            <InfoRow label="نام پدر" value={person.fatherName} />
            <InfoRow label="جنسیت" value={genderLabel[person.gender] ?? person.gender} />
            <InfoRow label="نوع استخدام" value={empTypeLabel[person.employmentType] ?? person.employmentType} />
            <InfoRow label="دپارتمان" value={person.department} />
            <InfoRow label="شهر" value={person.city} />
          </div>
          <div className="card p-5">
            <h3 className="font-semibold mb-3">آخرین درخواست‌های اعتبار</h3>
            {creditRequests.length === 0 && <p className="text-sm text-muted-foreground">درخواستی ثبت نشده</p>}
            {creditRequests.map((cr) => (
              <div key={cr.id} className="flex justify-between items-center py-2 border-b border-border last:border-0 text-sm">
                <span>{cr.supplier.name}</span>
                <span className="text-muted-foreground">{fmt(cr.monthlyLimit as unknown as number)} ریال</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Container>
  )
}
