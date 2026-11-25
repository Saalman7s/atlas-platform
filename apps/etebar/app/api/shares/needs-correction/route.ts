import { NextResponse } from 'next/server'
import type { AtlasRole } from '@atlas/auth'
import { jsonError, requireOrganizationId, requireSession } from '@/lib/api-helpers'
import { IDENTITY_ADMIN_ROLES } from '@/lib/identity/settings'
import { loadShareholderCandidates } from '@/lib/shares/identity-batch'
import { getIdentityProblems } from '@/lib/identity/identity-problems'
import { getLastCheckOutcomesMap } from '@/lib/identity/last-check-outcomes'
import { isRemindSmsTemplateConfigured } from '@/lib/shares/remind-sms'

/**
 * GET /api/shares/needs-correction — تب «نیازمند اصلاح» پنل مدیر (SHAREHOLDER_REGISTER.md §۶):
 * سهامداران/خریدارانی که `getIdentityProblems` برایشان غیرخالی است.
 */
export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!IDENTITY_ADMIN_ROLES.includes(user.role as AtlasRole)) return jsonError('شما دسترسی لازم برای این عملیات را ندارید', 403)

  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('لطفاً ابتدا سازمان فعال را انتخاب کنید', 400)

  const candidates = await loadShareholderCandidates(organizationId)
  const outcomesMap = await getLastCheckOutcomesMap(candidates.map((c) => c.id))

  const items = candidates
    .map((p) => {
      const outcomes = outcomesMap.get(p.id) ?? { lastIdentityOutcome: undefined, lastMobileOutcome: undefined }
      const problems = getIdentityProblems({ ...p, ...outcomes })
      if (problems.length === 0) return null
      return {
        personnelId: p.id,
        firstName: p.firstName,
        lastName: p.lastName,
        personnelCode: p.personnelCode,
        nationalCode: p.nationalCode,
        mobile: p.mobile,
        problems,
      }
    })
    .filter((x): x is NonNullable<typeof x> => x != null)

  return NextResponse.json({ success: true, data: { items, smsReminderAvailable: await isRemindSmsTemplateConfigured() } })
}
