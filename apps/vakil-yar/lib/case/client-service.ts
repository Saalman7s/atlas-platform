// منطق موکل (S1-H) — همان الگوی case-service.ts: صفحات app/dashboard/clients/** و
// app/api/clients/** فقط از این فایل صدا می‌زنند، منطق Prisma مستقیم در page/route نمی‌نویسیم.
// موکل به مؤسسه (Tenant) تعلق دارد، نه به یک عضویت خاص — هر عضو تنانت (هر نقشی) می‌تواند
// فهرست موکلین را ببیند/ثبت کند، چون فرم پرونده (case-service.createCase) هم برای همه‌ی
// نقش‌ها نیاز به ساخت/انتخاب موکل inline دارد؛ محدودکردن این صفحه به یک قابلیت خاص در
// دامنه‌ی این تسک نیست (رجوع به گزارش نشست).
import { db, Gender } from '@/lib/db'

export type ClientFilters = {
  search?: string
}

function deriveFullName(input: { fullName?: string; firstName?: string; lastName?: string }): string {
  if (input.fullName?.trim()) return input.fullName.trim()
  return [input.firstName?.trim(), input.lastName?.trim()].filter(Boolean).join(' ')
}

export async function listClientsForTenant(tenantId: string, filters: ClientFilters = {}) {
  const where: Record<string, unknown> = { tenantId }
  if (filters.search) {
    where.OR = [
      { fullName: { contains: filters.search, mode: 'insensitive' } },
      { mobile: { contains: filters.search, mode: 'insensitive' } },
      { nationalCode: { contains: filters.search, mode: 'insensitive' } },
    ]
  }

  return db.client.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: { _count: { select: { cases: true } } },
  })
}

export type ClientInput = {
  fullName?: string
  firstName?: string
  lastName?: string
  gender?: Gender
  mobile?: string
  nationalCode?: string
  email?: string
  address?: string
  note?: string
}

export async function createClient(tenantId: string, input: ClientInput) {
  return db.client.create({
    data: {
      tenantId,
      fullName: deriveFullName(input),
      firstName: input.firstName?.trim() || undefined,
      lastName: input.lastName?.trim() || undefined,
      gender: input.gender,
      mobile: input.mobile?.trim() || undefined,
      nationalCode: input.nationalCode?.trim() || undefined,
      email: input.email?.trim() || undefined,
      address: input.address?.trim() || undefined,
      note: input.note?.trim() || undefined,
    },
  })
}

async function assertClientInTenant(tenantId: string, clientId: string) {
  const record = await db.client.findFirst({ where: { id: clientId, tenantId } })
  if (!record) throw new Error('NOT_FOUND')
  return record
}

export async function getClientDetail(tenantId: string, clientId: string) {
  await assertClientInTenant(tenantId, clientId)
  return db.client.findFirst({
    where: { id: clientId, tenantId },
    include: {
      cases: { orderBy: { createdAt: 'desc' }, select: { id: true, caseNumber: true, subject: true, status: true } },
    },
  })
}

export async function updateClient(tenantId: string, clientId: string, input: ClientInput) {
  const existing = await assertClientInTenant(tenantId, clientId)
  const data: Record<string, unknown> = {
    firstName: input.firstName?.trim() || undefined,
    lastName: input.lastName?.trim() || undefined,
    gender: input.gender,
    mobile: input.mobile?.trim() || undefined,
    nationalCode: input.nationalCode?.trim() || undefined,
    email: input.email?.trim() || undefined,
    address: input.address?.trim() || undefined,
    note: input.note?.trim() || undefined,
  }
  // اگر فقط یکی از firstName/lastName در این درخواست partial آمده، آن یکی دیگر را از
  // رکورد موجود می‌گیریم — وگرنه fullName با نصفه‌ی جدید overwrite می‌شود (باگ واقعی که
  // با curl پیدا شد: PATCH فقط lastName باعث شد fullName نام کوچک قبلی را گم کند).
  if (input.fullName?.trim() || input.firstName !== undefined || input.lastName !== undefined) {
    data.fullName = deriveFullName({
      fullName: input.fullName,
      firstName: input.firstName !== undefined ? input.firstName : existing.firstName ?? undefined,
      lastName: input.lastName !== undefined ? input.lastName : existing.lastName ?? undefined,
    })
  }
  return db.client.update({ where: { id: clientId }, data })
}
