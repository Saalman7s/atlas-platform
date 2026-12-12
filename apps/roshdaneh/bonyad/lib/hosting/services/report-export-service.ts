import * as XLSX from 'xlsx'
import { db, PersonStatus, PersonType } from '@/bonyad/lib/hosting/db'
import { genderLabels, ageGroupLabels, personStatusLabels } from '@/bonyad/lib/hosting/constants/person'

function buildWorkbook(rows: Record<string, unknown>[], sheetName: string): Buffer {
  const sheet = XLSX.utils.json_to_sheet(rows)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, sheet, sheetName)
  return XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' }) as Buffer
}

/** هر سرپرست + همراهانش: کد گروه، نام، نسبت، جنسیت، رده سنی، کارت، وضعیت، استان/شهر. */
export async function exportGroups(tenantId: string, eventId: string): Promise<Buffer> {
  const groups = await db.group.findMany({
    where: { tenantId, eventId },
    include: {
      members: { include: { card: { select: { number: true } } }, orderBy: [{ isSupervisor: 'desc' }, { createdAt: 'asc' }] },
    },
    orderBy: { code: 'asc' },
  })

  const rows = groups.flatMap((group) =>
    group.members
      .filter((p) => p.status !== PersonStatus.CANCELLED)
      .map((p) => ({
        'کد گروه': group.code,
        نام: p.firstName,
        'نام‌خانوادگی': p.lastName,
        نسبت: p.isSupervisor ? 'سرپرست' : (p.relationToSupervisor ?? ''),
        جنسیت: genderLabels[p.gender] ?? p.gender,
        'رده‌ی سنی': ageGroupLabels[p.ageGroup] ?? p.ageGroup,
        'شماره کارت': p.card?.number ?? '',
        وضعیت: personStatusLabels[p.status] ?? p.status,
        استان: p.province ?? '',
        شهر: p.city ?? '',
      }))
  )

  return buildWorkbook(rows, 'گروه‌ها')
}

/** شماره‌های موبایل یکتا + اطلاعات کامل صاحبش — برای سامانه‌ی پیامکی خارجی. */
export async function exportPhones(tenantId: string, eventId: string): Promise<Buffer> {
  const persons = await db.person.findMany({
    where: { tenantId, eventId, personType: PersonType.GUEST, mobile: { not: null }, status: { not: PersonStatus.CANCELLED } },
    include: { group: { select: { code: true } } },
    orderBy: { createdAt: 'asc' },
  })

  const seenMobiles = new Set<string>()
  const rows: Record<string, unknown>[] = []
  for (const p of persons) {
    if (!p.mobile || seenMobiles.has(p.mobile)) continue
    seenMobiles.add(p.mobile)
    rows.push({
      موبایل: p.mobile,
      نام: p.firstName,
      'نام‌خانوادگی': p.lastName,
      'کد ملی': p.nationalCode ?? '',
      جنسیت: genderLabels[p.gender] ?? p.gender,
      'کد گروه': p.group!.code,
      وضعیت: personStatusLabels[p.status] ?? p.status,
    })
  }

  return buildWorkbook(rows, 'شماره‌ها')
}

/** پاسخ‌های نظرسنجی برای پنل نتایج — یک ردیف per پاسخ با میانگین امتیاز موضوعات. */
export async function exportSurveyResponses(tenantId: string, eventId: string): Promise<Buffer> {
  const responses = await db.surveyResponse.findMany({
    where: { tenantId, eventId },
    include: {
      person: { select: { firstName: true, lastName: true, mobile: true, group: { select: { code: true } } } },
      answers: true,
    },
    orderBy: { submittedAt: 'desc' },
  })

  const rows = responses.map((r) => ({
    نام: r.person.firstName,
    'نام‌خانوادگی': r.person.lastName,
    موبایل: r.person.mobile ?? '',
    'کد گروه': r.person.group!.code,
    'رضایت کلی': r.overallScore ?? '',
    NPS: r.npsScore ?? '',
    'باز هم می‌آید': r.wouldReturn === null ? '' : r.wouldReturn ? 'بله' : 'خیر',
    'نحوه آشنایی': r.howHeard ?? '',
    نظر: r.comment ?? '',
    'میانگین امتیاز موضوعات': r.answers.length > 0 ? Number((r.answers.reduce((s, a) => s + a.score, 0) / r.answers.length).toFixed(2)) : '',
  }))

  return buildWorkbook(rows, 'نظرسنجی')
}
