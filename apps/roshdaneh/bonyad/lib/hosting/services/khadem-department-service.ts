import { db, PersonType } from '@/bonyad/lib/hosting/db'
import type {
  CreateKhademDepartmentValues,
  UpdateKhademDepartmentValues,
} from '@/bonyad/lib/hosting/validations/khadem-department'

export type KhademDepartmentNode = {
  id: string
  name: string
  active: boolean
  parentId: string | null
  supervisor: { id: string; firstName: string; lastName: string } | null
  children: KhademDepartmentNode[]
}

/** per-tenant، بین دوره‌ها باقی می‌ماند — به eventId وابسته نیست (طبق تصمیم معماری). */
export async function listDepartmentsTree(tenantId: string): Promise<KhademDepartmentNode[]> {
  const flat = await db.khademDepartment.findMany({
    where: { tenantId },
    include: { supervisor: { select: { id: true, firstName: true, lastName: true } } },
    orderBy: { createdAt: 'asc' },
  })

  const byId = new Map<string, KhademDepartmentNode>(
    flat.map((d) => [
      d.id,
      { id: d.id, name: d.name, active: d.active, parentId: d.parentId, supervisor: d.supervisor, children: [] },
    ])
  )
  const roots: KhademDepartmentNode[] = []
  for (const node of byId.values()) {
    if (node.parentId && byId.has(node.parentId)) {
      byId.get(node.parentId)!.children.push(node)
    } else {
      roots.push(node)
    }
  }
  return roots
}

/** برای Select انتخاب بخش/زیربخش هنگام افزودن خادم — فقط بخش‌های فعال، مسطح با برچسب سلسله‌مراتبی. */
export async function listActiveDepartmentsFlat(tenantId: string) {
  const departments = await db.khademDepartment.findMany({
    where: { tenantId, active: true },
    orderBy: { createdAt: 'asc' },
  })
  const byId = new Map(departments.map((d) => [d.id, d]))
  return departments.map((d) => ({
    id: d.id,
    name: d.name,
    parentId: d.parentId,
    label: d.parentId && byId.get(d.parentId) ? `${byId.get(d.parentId)!.name} / ${d.name}` : d.name,
  }))
}

/** برای Select انتخاب سرپرست — فقط خادمانی که هنوز سرپرست بخش دیگری نیستند. */
export async function listSupervisorCandidates(tenantId: string, eventId: string, excludeDepartmentId?: string) {
  return db.person.findMany({
    where: {
      tenantId,
      eventId,
      personType: PersonType.KHADEM,
      OR: [{ supervisorOfDepartment: null }, ...(excludeDepartmentId ? [{ supervisorOfDepartment: { id: excludeDepartmentId } }] : [])],
    },
    select: { id: true, firstName: true, lastName: true },
    orderBy: { firstName: 'asc' },
  })
}

export async function createDepartment(tenantId: string, data: CreateKhademDepartmentValues) {
  if (data.parentId) {
    const parent = await db.khademDepartment.findFirst({ where: { id: data.parentId, tenantId } })
    if (!parent) throw new Error('NOT_FOUND: بخش والد یافت نشد')
    if (parent.parentId) throw new Error('زیربخش نمی‌تواند خودش زیربخش داشته باشد')
  }
  return db.khademDepartment.create({
    data: { tenantId, parentId: data.parentId ?? null, name: data.name },
  })
}

export async function updateDepartment(tenantId: string, id: string, data: UpdateKhademDepartmentValues) {
  const department = await db.khademDepartment.findFirst({ where: { id, tenantId } })
  if (!department) throw new Error('NOT_FOUND: بخش یافت نشد')
  return db.khademDepartment.update({ where: { id }, data })
}

/**
 * سرپرست فقط برای بخش‌های مادر (parentId=null) معنا دارد و باید خودش یک خادم از پیش‌ساخته‌شده
 * باشد (الگوی Group.supervisorId) — چون رابطه‌ی یک‌به‌یک است، سرپرست قبلی این بخش (اگر بود)
 * خودکار آزاد می‌شود.
 */
export async function setDepartmentSupervisor(tenantId: string, id: string, supervisorId: string | null) {
  const department = await db.khademDepartment.findFirst({ where: { id, tenantId } })
  if (!department) throw new Error('NOT_FOUND: بخش یافت نشد')
  if (department.parentId) throw new Error('فقط بخش‌های مادر سرپرست دارند')

  if (supervisorId) {
    const person = await db.person.findFirst({ where: { id: supervisorId, tenantId, personType: PersonType.KHADEM } })
    if (!person) throw new Error('NOT_FOUND: خادم یافت نشد')
  }

  return db.khademDepartment.update({ where: { id }, data: { supervisorId } })
}
