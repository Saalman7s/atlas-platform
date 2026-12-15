import { isDeepStrictEqual } from 'node:util'
import { z } from 'zod'
import { db, type Prisma } from '@/lib/db'
import { GovernanceError } from '@/lib/governance/errors'
import { assertSocialAdministrator } from '@/lib/governance/social-admin'
import { verifyCurrentPassword } from '@/lib/governance/reauth'
import { canReadOwnActivity, canRecordActivity, publicActivityWhere } from './access'
import { activityInput, catalogAction, formFields, validateValues } from './contract'

export class ActivityError extends Error {
  constructor(readonly status: number, message: string) { super(message) }
}

const formSelect = {
  id: true, version: true, fields: true,
  type: { select: { id: true, key: true, label: true, behavior: true, category: { select: { id: true, key: true, label: true } } } },
} satisfies Prisma.PersonalActivityFormSelect
const activitySelect = {
  id: true, occurredAt: true, recordedAt: true, durationMinutes: true, visibility: true, values: true,
  form: { select: formSelect }, book: { select: { id: true, title: true, author: true } }, endingPage: true,
} satisfies Prisma.PersonalActivitySelect

export async function activityCatalog() {
  const [categories, types] = await Promise.all([
    db.personalActivityCategory.findMany({ orderBy: [{ position: 'asc' }, { label: 'asc' }], select: { id: true, key: true, label: true, parentId: true } }),
    db.personalActivityType.findMany({
      where: { archivedAt: null },
      select: { id: true, key: true, label: true, categoryId: true, behavior: true, versions: { select: { id: true, version: true, fields: true }, orderBy: { version: 'desc' }, take: 1 } },
      orderBy: [{ label: 'asc' }, { id: 'asc' }],
    }),
  ])
  return {
    categories,
    types: types.flatMap(({ versions, ...type }) => {
      const current = versions[0]
      if (!current) return []
      const fields = formFields.safeParse(current.fields)
      return fields.success ? [{ ...type, form: { id: current.id, version: current.version, fields: fields.data } }] : []
    }),
  }
}

export async function changeActivityCatalog(userId: string, input: z.infer<typeof catalogAction>) {
  if (!(await assertSocialAdministrator(userId)).canManageActivityCatalog) throw new GovernanceError('FORBIDDEN')
  const proof = await verifyCurrentPassword(userId, 'social', input.reauthPassword)
  return db.$transaction(async (tx) => {
    if (!(await assertSocialAdministrator(userId, tx)).canManageActivityCatalog) throw new GovernanceError('FORBIDDEN')
    await proof.assertCurrent({ social: tx })

    let id: string
    let version = 1
    if (input.action === 'category') {
      if (input.parentId && !await tx.personalActivityCategory.findUnique({ where: { id: input.parentId }, select: { id: true } })) {
        throw new ActivityError(404, 'دستهٔ والد پیدا نشد.')
      }
      const category = await tx.personalActivityCategory.create({ data: { key: input.key, label: input.label, parentId: input.parentId }, select: { id: true } })
      id = category.id
    } else if (input.action === 'type') {
      if (!await tx.personalActivityCategory.findUnique({ where: { id: input.categoryId }, select: { id: true } })) {
        throw new ActivityError(404, 'دستهٔ فعالیت پیدا نشد.')
      }
      const type = await tx.personalActivityType.create({
        data: { key: input.key, label: input.label, categoryId: input.categoryId, versions: { create: { version, fields: input.fields } } },
        select: { id: true },
      })
      id = type.id
    } else {
      const type = await tx.personalActivityType.findFirst({ where: { id: input.typeId, archivedAt: null }, select: {
        id: true, versions: { orderBy: { version: 'desc' }, take: 1, select: { version: true } },
      } })
      if (!type) throw new ActivityError(404, 'نوع فعالیت پیدا نشد.')
      id = type.id
      version = (type.versions[0]?.version ?? 0) + 1
      await tx.personalActivityForm.create({ data: { typeId: id, version, fields: input.fields } })
    }

    await tx.governanceAudit.create({ data: { actorId: userId, targetId: id, action: 'ACTIVITY_CATALOG_PUBLISH', details: { change: input.action, version } } })
    return { id, version }
  }, { isolationLevel: 'Serializable' })
}

const tehranDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit' })
export const activityDay = (date: Date) => tehranDay.format(date)

export async function recordActivity(userId: string, input: z.infer<typeof activityInput>) {
  if (!canRecordActivity(userId)) throw new GovernanceError('FORBIDDEN')
  if (!Number.isFinite(input.occurredAt.getTime()) || input.occurredAt.getTime() > Date.now() + 60_000) {
    throw new ActivityError(422, 'زمان انجام فعالیت معتبر نیست.')
  }

  return db.$transaction(async (tx) => {
    if (!await tx.user.findFirst({ where: { id: userId, isActive: true, accountStatus: 'active' }, select: { id: true } })) throw new GovernanceError('FORBIDDEN')
    const form = await tx.personalActivityForm.findUnique({ where: { id: input.formId }, select: {
      id: true, version: true, fields: true,
      type: { select: { behavior: true, archivedAt: true, versions: { orderBy: { version: 'desc' }, take: 1, select: { id: true } } } },
    } })
    if (!form) throw new ActivityError(404, 'فرم فعالیت پیدا نشد.')
    const fields = formFields.safeParse(form.fields)
    const values = fields.success ? validateValues(fields.data, input.values) : null
    if (!values) throw new ActivityError(422, 'ورودی‌ها با فرم فعالیت هم‌خوانی ندارند.')
    const prior = await tx.personalActivity.findUnique({
      where: { userId_requestId: { userId, requestId: input.requestId } }, select: activitySelect,
    })
    if (prior) {
      if (prior.form.id !== form.id || prior.occurredAt.getTime() !== input.occurredAt.getTime() || prior.visibility !== input.visibility
        || prior.durationMinutes !== (input.durationMinutes ?? null) || (prior.book?.id ?? null) !== (input.bookId ?? null)
        || prior.endingPage !== (input.endingPage ?? null) || !isDeepStrictEqual(prior.values, values)) {
        throw new ActivityError(409, 'این شناسه برای درخواست دیگری ثبت شده است.')
      }
      return { activity: prior, created: false }
    }
    if (form.type.archivedAt || form.type.versions[0]?.id !== form.id) throw new ActivityError(409, 'فرم تازه‌ای منتشر شده است. صفحه را تازه‌سازی کنید.')
    const reading = form.type.behavior === 'READING'
    if (reading !== Boolean(input.bookId) || !reading && input.endingPage) throw new ActivityError(422, 'کتاب را فقط در فرم مطالعه انتخاب کنید.')
    if (input.bookId) {
      const book = await tx.book.findUnique({ where: { id: input.bookId }, select: { pages: true } })
      if (!book) throw new ActivityError(404, 'کتاب پیدا نشد.')
      if (book.pages && input.endingPage && input.endingPage > book.pages) throw new ActivityError(422, 'صفحهٔ ثبت‌شده از تعداد صفحه‌های کتاب بیشتر است.')
    }

    const activity = await tx.personalActivity.create({
      data: { userId, formId: input.formId, requestId: input.requestId, occurredAt: input.occurredAt, durationMinutes: input.durationMinutes,
        visibility: input.visibility, values, bookId: input.bookId, endingPage: input.endingPage },
      select: activitySelect,
    })
    if (input.bookId) {
      const day = new Date(`${activityDay(input.occurredAt)}T00:00:00.000Z`)
      await tx.readingDay.createMany({ data: [{ userId, day }], skipDuplicates: true })
      if (input.endingPage) await tx.progressUpdate.create({ data: { userId, bookId: input.bookId, pagesRead: input.endingPage } })
    }
    const awards = [{ userId, kind: 'ACHIEVEMENT', source: 'first-activity', title: 'نخستین فعالیت ثبت‌شده' }]
    if (reading) {
      awards.push({ userId, kind: 'MEDAL', source: 'first-reading', title: 'شروع مسیر مطالعه' })
      if (await tx.readingDay.count({ where: { userId } }) >= 7) {
        awards.push({ userId, kind: 'MEDAL', source: 'seven-reading-days', title: 'هفت روز مطالعه' })
      }
    }
    await tx.growthAward.createMany({ data: awards, skipDuplicates: true })
    return { activity, created: true }
  }, { isolationLevel: 'Serializable' })
}

export type ActivityCursor = { activityId: string; occurredAt: Date }
const cursorSchema = z.strictObject({ activityId: z.string().min(1).max(100), occurredAt: z.iso.datetime() })

export function readActivityCursor(raw: string | null): ActivityCursor | null {
  if (!raw) return null
  if (raw.length > 512 || !/^[A-Za-z0-9_-]+$/.test(raw)) throw new ActivityError(422, 'نشانگر صفحه معتبر نیست.')
  try {
    const { activityId, occurredAt } = cursorSchema.parse(JSON.parse(Buffer.from(raw, 'base64url').toString('utf8')))
    return { activityId, occurredAt: new Date(occurredAt) }
  } catch {
    throw new ActivityError(422, 'نشانگر صفحه معتبر نیست.')
  }
}

const cursorWhere = (cursor: ActivityCursor | null): Prisma.PersonalActivityWhereInput => cursor ? { OR: [
  { occurredAt: { lt: cursor.occurredAt } },
  { occurredAt: cursor.occurredAt, id: { lt: cursor.activityId } },
] } : {}

export async function ownTimeline(userId: string, cursor: ActivityCursor | null, category?: string, from?: Date, until?: Date) {
  if (!canReadOwnActivity(userId, userId)) throw new GovernanceError('FORBIDDEN')
  const rows = await db.personalActivity.findMany({
    where: { userId, ...cursorWhere(cursor), occurredAt: { gte: from, lt: until },
      ...(category && { form: { type: { category: { key: category } } } }) },
    select: activitySelect, orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }], take: 21,
  })
  const last = rows[19]
  return { activities: rows.slice(0, 20),
    next: rows.length > 20 && last ? Buffer.from(JSON.stringify({ activityId: last.id, occurredAt: last.occurredAt.toISOString() })).toString('base64url') : null }
}

const publicActivitySelect = {
  occurredAt: true, form: { select: { type: { select: { category: { select: { key: true, label: true } } } } } },
} satisfies Prisma.PersonalActivitySelect

export async function publicTimeline(viewerId: string, ownerId: string) {
  const rows = await db.personalActivity.findMany({
    where: { ...publicActivityWhere(viewerId), userId: ownerId }, select: publicActivitySelect,
    orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }], take: 20,
  })
  return { activities: rows.map((row) => ({ day: activityDay(row.occurredAt), category: row.form.type.category })) }
}
