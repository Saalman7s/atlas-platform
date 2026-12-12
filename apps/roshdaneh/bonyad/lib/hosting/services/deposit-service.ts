import { db, DepositStatus } from '@/bonyad/lib/hosting/db'
import type { Prisma } from '@prisma/bonyad-roshd-client'
import type { CreateDepositValues } from '@/bonyad/lib/hosting/validations/deposit'
import { idDocTypeLabels } from '@/bonyad/lib/hosting/constants/person'

type Tx = Prisma.TransactionClient

export class PersonNotFoundError extends Error {}

/**
 * قبض‌های امانتِ برجای‌مانده (STORED) این افراد — برای هشدار قبل از خروج کامل (تا اپراتور
 * یادش بماند وسیله را فیزیکاً تحویل بدهد).
 */
export async function getStoredDepositsByPersonIds(tenantId: string, eventId: string, personIds: string[]) {
  if (personIds.length === 0) return []
  return db.deposit.findMany({
    where: { tenantId, eventId, personId: { in: personIds }, status: DepositStatus.STORED },
    include: { items: true },
    orderBy: { receiptNumber: 'asc' },
  })
}

/**
 * تمام قبض‌های امانت (هر وضعیتی) این افراد — برای نمایش تاریخچه‌ی کامل امانات یک گروه در
 * صفحه‌ی جزئیات گروه (برخلاف getStoredDepositsByPersonIds که فقط STORED را برای هشدار خروج می‌دهد).
 */
export async function getDepositsByPersonIds(tenantId: string, eventId: string, personIds: string[]) {
  if (personIds.length === 0) return []
  return db.deposit.findMany({
    where: { tenantId, eventId, personId: { in: personIds } },
    include: { items: true },
    orderBy: { storedAt: 'desc' },
  })
}

/**
 * BR-14 تکمیلی: هم‌زمان با خروج کامل فرد/گروه، امانات برجای‌مانده‌ی آن‌ها هم بازگشت‌خورده
 * علامت‌گذاری می‌شود (فرض بر تحویل فیزیکی هم‌زمان با خروج است). داخل همان تراکنش خروج فراخوانی می‌شود.
 */
export async function returnDepositsForPersons(
  tx: Tx,
  tenantId: string,
  eventId: string,
  personIds: string[],
  returnedById: string
) {
  if (personIds.length === 0) return
  await tx.deposit.updateMany({
    where: { tenantId, eventId, personId: { in: personIds }, status: DepositStatus.STORED },
    data: { status: DepositStatus.RETURNED, returnedAt: new Date(), returnedById },
  })
}

/**
 * هنگام پذیرش، مدرک شناسایی انتخاب‌شده در فرم (idDocType) به‌عنوان یک قلم امانت به نام سرپرست
 * ثبت می‌شود تا شماره قبض یادداشت و در پایان دوره تحویل داده شود.
 */
export async function createIdDocDeposit(
  tenantId: string,
  eventId: string,
  storedById: string,
  personId: string,
  idDocType: string
) {
  return createDeposit(tenantId, eventId, storedById, {
    personId,
    items: [{ title: idDocTypeLabels[idDocType] ?? idDocType, quantity: 1 }],
  })
}

/**
 * BR-06: هر امانت یک قبض شماره‌دار (receiptNumber متوالی در دوره) با یک یا چند قلم.
 * سپارنده الزاماً یکی از میهمانان حاضر دوره‌ی جاری است (انتخاب‌شده با جست‌وجو، نه تایپ آزاد)؛
 * نام/کد ملی/شماره کارت/موبایل قبض از رکورد Person همان لحظه مشتق می‌شود، نه از ورودی کاربر.
 */
export async function createDeposit(
  tenantId: string,
  eventId: string,
  storedById: string,
  data: CreateDepositValues
) {
  const person = await db.person.findFirst({
    where: { id: data.personId, tenantId, eventId },
    select: { firstName: true, lastName: true, nationalCode: true, mobile: true, card: { select: { number: true } } },
  })
  if (!person) throw new PersonNotFoundError('میهمان انتخاب‌شده یافت نشد')

  return db.$transaction(async (tx) => {
    const last = await tx.deposit.findFirst({
      where: { tenantId, eventId },
      orderBy: { receiptNumber: 'desc' },
      select: { receiptNumber: true },
    })
    const receiptNumber = (last?.receiptNumber ?? 0) + 1

    const deposit = await tx.deposit.create({
      data: {
        tenantId,
        eventId,
        receiptNumber,
        depositorName: `${person.firstName} ${person.lastName}`,
        depositorNc: person.nationalCode,
        cardNumber: person.card?.number ?? null,
        phone: person.mobile,
        note: data.note || null,
        personId: data.personId,
        storedById,
        items: {
          create: data.items.map((item) => ({
            title: item.title,
            quantity: item.quantity,
            note: item.note || null,
          })),
        },
      },
      include: { items: true },
    })

    return deposit
  })
}

export async function getDepositWithItems(tenantId: string, id: string) {
  return db.deposit.findFirst({
    where: { id, tenantId },
    include: { items: true, event: { select: { name: true } } },
  })
}

export class DepositNotFoundError extends Error {}
export class DepositAlreadyReturnedError extends Error {}

/**
 * BR-06: بازگشت همیشه کامل است؛ تحویل جزئی نداریم.
 */
export async function returnDeposit(tenantId: string, eventId: string, id: string, returnedById: string) {
  const deposit = await db.deposit.findFirst({ where: { id, tenantId, eventId } })
  if (!deposit) throw new DepositNotFoundError('قبض امانت یافت نشد')
  if (deposit.status !== 'STORED') throw new DepositAlreadyReturnedError('این قبض قبلاً بازگشت داده شده است')

  return db.deposit.update({
    where: { id },
    data: { status: 'RETURNED', returnedAt: new Date(), returnedById },
    include: { items: true },
  })
}

/**
 * فهرست قبض‌های امانت با فیلتر وضعیت (F2-3) + جست‌وجوی شماره قبض/شماره کارت/کد ملی/نام سپارنده، برای DataGrid.
 */
export async function listDeposits(
  tenantId: string,
  eventId: string,
  params: { status?: DepositStatus; search?: string; page: number; pageSize: number }
) {
  const { status, search, page, pageSize } = params
  const q = search?.trim()
  // طول ≤۹ رقم تا از overflow ستون Int (کد ملی ۱۰رقمی است و می‌تواند از سقف Int عبور کند) جلوگیری شود
  const isNumeric = !!q && /^\d+$/.test(q) && q.length <= 9

  const where = {
    tenantId,
    eventId,
    ...(status ? { status } : {}),
    ...(q
      ? {
          OR: [
            ...(isNumeric ? [{ receiptNumber: Number(q) }, { cardNumber: Number(q) }] : []),
            { depositorName: { contains: q, mode: 'insensitive' as const } },
            { depositorNc: { contains: q } },
          ],
        }
      : {}),
  }

  const [items, total] = await Promise.all([
    db.deposit.findMany({
      where,
      include: { items: true },
      orderBy: { storedAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    db.deposit.count({ where }),
  ])

  return { items, total }
}
