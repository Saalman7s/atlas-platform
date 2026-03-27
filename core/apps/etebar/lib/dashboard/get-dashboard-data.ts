import { Role } from '@etebar/database'
import { db } from '@/lib/db'
import { generateNotifications } from '@/lib/notifications/generate'

export async function getDashboardData(user: {
  id: string
  name: string
  role: Role
  organizationId?: string | null
  lastLoginAt?: Date | string | null
}) {
  await generateNotifications(user.id)

  const organizationId = user.role === Role.SUPER_ADMIN ? undefined : user.organizationId ?? undefined
  const where = organizationId ? { organizationId } : {}

  const [personnel, suppliers, contracts, requests, installments] = await Promise.all([
    db.personnel.count({ where: { ...where, deletedAt: null } }),
    db.supplier.count({ where }),
    db.contract.count({ where }),
    db.creditRequest.count({ where }),
    db.installment.aggregate({ where, _sum: { remainingAmount: true }, _count: true }),
  ])

  return {
    user: { name: user.name, role: user.role, lastLogin: user.lastLoginAt ?? null },
    kpis: {
      personnel,
      suppliers,
      contracts,
      requests,
      installments: {
        count: installments._count,
        remainingAmount: Number(installments._sum.remainingAmount ?? 0),
      },
    },
  }
}
