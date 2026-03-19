import { notFound } from 'next/navigation'
import Link from 'next/link'
import { db } from '@/lib/db'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { StatusBadge } from '../_components/status-badge'
import { genderLabels, employmentTypeLabels } from '@/lib/constants/personnel'

interface Props {
  params: Promise<{ id: string }>
}

export default async function PersonnelDetailPage({ params }: Props) {
  const { id } = await params
  const person = await db.personnel.findUnique({
    where: { id, deletedAt: null },
    include: {
      organization: { select: { id: true, name: true } },
      createdBy: { select: { name: true } },
    },
  })

  if (!person) notFound()

  function Row({ label, value }: { label: string; value?: string | null }) {
    return (
      <div className="flex flex-col gap-0.5">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className="text-sm font-medium">{value || '—'}</span>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/dashboard" className="hover:text-foreground">داشبورد</Link>
        <KeenIcon icon="arrow-left" className="text-xs" />
        <Link href="/dashboard/personnel" className="hover:text-foreground">پرسنل</Link>
        <KeenIcon icon="arrow-left" className="text-xs" />
        <span className="text-foreground">{person.firstName} {person.lastName}</span>
      </div>

      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-primary/10 text-primary flex items-center justify-center text-2xl font-bold">
            {person.firstName[0]}{person.lastName[0]}
          </div>
          <div>
            <h1 className="text-2xl font-bold">{person.firstName} {person.lastName}</h1>
            <div className="flex items-center gap-3 mt-1">
              <span className="text-sm text-muted-foreground">کد: {person.personnelCode}</span>
              <StatusBadge status={person.status} />
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/dashboard/personnel/${id}/edit`}>
            <Button variant="outline" size="sm">
              <KeenIcon icon="pencil" className="me-2 text-sm" />
              ویرایش
            </Button>
          </Link>
          <Link href="/dashboard/personnel">
            <Button variant="outline" size="sm">
              <KeenIcon icon="arrow-right" className="me-2 text-sm" />
              بازگشت
            </Button>
          </Link>
        </div>
      </div>

      {/* Info Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Personal */}
        <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
          <h2 className="font-semibold mb-4 flex items-center gap-2">
            <KeenIcon icon="user" className="text-primary" />
            اطلاعات شخصی
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <Row label="کد ملی" value={person.nationalCode} />
            <Row label="جنسیت" value={genderLabels[person.gender]} />
            <Row label="نام پدر" value={person.fatherName} />
            <Row label="تاریخ تولد" value={person.birthDate ? new Date(person.birthDate).toLocaleDateString('fa-IR') : null} />
            <Row label="موبایل" value={person.mobile} />
            <Row label="تلفن ثابت" value={person.phone} />
            <Row label="ایمیل" value={person.email} />
          </div>
        </div>

        {/* Job */}
        <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
          <h2 className="font-semibold mb-4 flex items-center gap-2">
            <KeenIcon icon="briefcase" className="text-primary" />
            اطلاعات شغلی
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <Row label="سازمان" value={person.organization?.name} />
            <Row label="واحد" value={person.department} />
            <Row label="سمت" value={person.position} />
            <Row label="نوع استخدام" value={employmentTypeLabels[person.employmentType]} />
            <Row label="تاریخ استخدام" value={person.employmentDate ? new Date(person.employmentDate).toLocaleDateString('fa-IR') : null} />
          </div>
        </div>

        {/* Financial */}
        <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
          <h2 className="font-semibold mb-4 flex items-center gap-2">
            <KeenIcon icon="wallet" className="text-primary" />
            اطلاعات مالی
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <Row label="بانک" value={person.bankName ? `بانک ${person.bankName}` : null} />
            <Row label="شماره حساب" value={person.bankAccount} />
            <Row label="شماره شبا" value={person.shebaNumber} />
            <Row label="سقف اعتبار" value={person.maxCredit ? `${Number(person.maxCredit).toLocaleString('fa-IR')} ریال` : null} />
          </div>
        </div>

        {/* Address */}
        <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
          <h2 className="font-semibold mb-4 flex items-center gap-2">
            <KeenIcon icon="geolocation" className="text-primary" />
            آدرس
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <Row label="استان" value={person.province} />
            <Row label="شهر" value={person.city} />
            <Row label="کد پستی" value={person.postalCode} />
            <div className="col-span-2">
              <Row label="آدرس" value={person.address} />
            </div>
          </div>
        </div>
      </div>

      {/* Meta */}
      <div className="text-xs text-muted-foreground flex items-center gap-4 mt-2">
        <span>ثبت‌کننده: {person.createdBy?.name ?? '—'}</span>
        <span>تاریخ ثبت: {new Date(person.createdAt).toLocaleDateString('fa-IR')}</span>
      </div>
    </div>
  )
}
