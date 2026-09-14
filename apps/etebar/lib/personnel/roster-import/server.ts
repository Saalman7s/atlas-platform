import { randomUUID } from 'node:crypto'
import type { AtlasRole } from '@atlas/auth'
import { db, Prisma } from '@/lib/db'
import { orderActiveSheets, planSheet, planWorkbook, type SheetPlan } from './plan-workbook'
import type { ExistingPersonnel, RawSheet, RosterSheetConfig } from './types'

/**
 * لایهٔ دیتابیس ورود لیست کارکنان — منطق تصمیم در `plan-*.ts` (خالص) است؛ این فایل فقط تصویر
 * رکوردها را می‌خواند و برنامه را می‌نویسد. عمداً از `index.ts` export نمی‌شود (کلاینت wizard
 * همان index را import می‌کند).
 */

/** §۷.۱ — در ماتریس RBAC مجوزی دقیقاً برای این سه نقش نیست (`personnel:edit` اپراتور را هم دارد) */
export const ROSTER_IMPORT_ROLES: AtlasRole[] = ['SUPER_ADMIN', 'ADMIN', 'ORGANIZATION_ADMIN']

const SNAPSHOT_SELECT = {
  id: true,
  personnelCode: true,
  nationalCode: true,
  firstName: true,
  lastName: true,
  position: true,
  employmentType: true,
  contractorName: true,
  contractorContractNo: true,
  rosterStatus: true,
  rosterListType: true,
  rosterListDate: true,
  attendanceStatus: true,
  attendanceListDate: true,
  identityVerifiedAt: true,
  deletedAt: true,
} satisfies Prisma.PersonnelSelect

type DbClient = Pick<Prisma.TransactionClient, 'personnel'>

/** همهٔ پرسنل سازمان، از جمله حذف‌شده‌ها (unique constraint کدها شاملشان است) */
export function loadRosterSnapshot(client: DbClient, organizationId: string): Promise<ExistingPersonnel[]> {
  return client.personnel.findMany({ where: { organizationId }, select: SNAPSHOT_SELECT })
}

export async function previewRosterImport(organizationId: string, configs: RosterSheetConfig[], sheets: RawSheet[]): Promise<SheetPlan[]> {
  return planWorkbook(configs, sheets, await loadRosterSnapshot(db, organizationId))
}

export interface CommittedSheet {
  importId: string
  plan: SheetPlan
}

/** ورودی‌های `planListSheet`/`planAttendanceSheet` برای ستون‌های شمارشی `RosterImport` */
function importRow(plan: SheetPlan) {
  const { counts } = plan
  return {
    listType: plan.kind === 'attendance' ? ('ATTENDANCE' as const) : plan.listType,
    listDate: plan.listDate,
    sheetName: plan.sheetName,
    totalRows: counts.totalRows,
    createdCount: counts.createdCount,
    updatedCount: counts.updatedCount,
    removedCount: counts.removedCount,
    unmatchedCount: counts.unmatchedCount,
    errorCount: counts.errorCount,
    report: {
      counts,
      ...(plan.kind === 'list'
        ? { listedBefore: plan.listedBefore }
        : { absentCount: plan.absentIds.length, onMissionCount: plan.onMissionIds.length, resetCount: plan.resetCount }),
      entries: plan.entries,
    } as unknown as Prisma.InputJsonValue,
  }
}

/**
 * commit برگه‌ها به ترتیب اجرا (غیبت آخر)، **یک تراکنش برای هر برگه**. داخل تراکنش برنامه دوباره
 * روی دادهٔ تازهٔ DB (بعد از قفل) ساخته می‌شود، نه از پیش‌نمایش — تا ورود هم‌زمان یا تغییر بین
 * پیش‌نمایش و تأیید نادیده نماند.
 *
 * قفل: `pg_advisory_xact_lock` روی کل ورود لیستِ **سازمان** (نه سازمان + نوع لیست): قاعدهٔ
 * هم‌پوشانی وضعیت نوع‌های دیگر را می‌خواند، پس دو ورود هم‌زمان PERMANENT و CONTRACTOR می‌توانستند
 * نوع یک فرد را روی هم بازنویسی کنند.
 *
 * اگر برگه‌ای شکست بخورد، برگه‌های قبلی ثبت‌شده می‌مانند و خطا بالا می‌رود (`committed` در خطا).
 */
export async function commitRosterImport(input: {
  organizationId: string
  userId: string
  userEmail: string
  ipAddress: string | null
  fileName: string
  configs: RosterSheetConfig[]
  sheets: RawSheet[]
}): Promise<CommittedSheet[]> {
  const { organizationId, userId, userEmail, ipAddress, fileName } = input
  const committed: CommittedSheet[] = []

  for (const config of orderActiveSheets(input.configs)) {
    const sheet = input.sheets.find((s) => s.name === config.sheetName)
    if (!sheet) continue

    try {
      const result = await db.$transaction(
        async (tx) => {
          await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`roster-import:${organizationId}`}))`

          const plan = planSheet(config, sheet, await loadRosterSnapshot(tx, organizationId))
          const importId = randomUUID()

          if (plan.kind === 'list') {
            if (plan.creates.length > 0) {
              await tx.personnel.createMany({
                data: plan.creates.map((c) => ({
                  ...c.data,
                  organizationId,
                  rosterImportId: importId,
                  status: 'ACTIVE' as const,
                  employmentStatus: 'ACTIVE' as const,
                  createdById: userId,
                })),
              })
            }
            for (const u of plan.updates) {
              await tx.personnel.update({ where: { id: u.id }, data: { ...u.data, rosterImportId: importId } })
            }
            if (plan.removedIds.length > 0) {
              await tx.personnel.updateMany({ where: { id: { in: plan.removedIds } }, data: { rosterStatus: 'REMOVED' } })
            }
          } else {
            await tx.personnel.updateMany({
              where: { organizationId, deletedAt: null },
              data: { attendanceStatus: 'PRESENT', attendanceListDate: plan.listDate },
            })
            if (plan.absentIds.length > 0) {
              await tx.personnel.updateMany({ where: { id: { in: plan.absentIds } }, data: { attendanceStatus: 'ABSENT' } })
            }
            if (plan.onMissionIds.length > 0) {
              await tx.personnel.updateMany({ where: { id: { in: plan.onMissionIds } }, data: { attendanceStatus: 'ON_MISSION' } })
            }
          }

          const row = importRow(plan)
          await tx.rosterImport.create({ data: { id: importId, organizationId, fileName, importedById: userId, ...row } })
          await tx.activityLog.create({
            data: {
              userId,
              userEmail,
              action: 'IMPORT',
              entity: 'RosterImport',
              entityId: importId,
              ipAddress,
              description:
                `ورود لیست ${row.listType} (${row.listDate}) از «${fileName}» / «${row.sheetName.trim()}»: ` +
                `${row.createdCount} جدید، ${row.updatedCount} به‌روزرسانی، ${row.removedCount} حذف از لیست، ` +
                `${row.unmatchedCount} بدون رکورد، ${row.errorCount} خطا`,
            },
          })
          return { importId, plan }
        },
        { timeout: 120_000, maxWait: 30_000 },
      )
      committed.push(result)
    } catch (error) {
      throw new RosterCommitError(config.sheetName, committed, error)
    }
  }

  return committed
}

export class RosterCommitError extends Error {
  constructor(
    readonly sheetName: string,
    readonly committed: CommittedSheet[],
    readonly cause: unknown,
  ) {
    super(cause instanceof Error ? cause.message : String(cause))
  }
}
