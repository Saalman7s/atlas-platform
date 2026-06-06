import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireOrganizationId, requireSession } from '@/lib/api-helpers'
import { ensureInstallmentSchemaCompat } from '@/lib/db-installment-compat'
import { calcInstallmentBreakdown } from '@/lib/utils/installment-calc'

const rowSchema = z.object({
  personnelCode: z.string().min(1),
  invoiceNumber: z.string().min(1),
  invoiceDate: z.string().min(1),
  totalAmount: z.number().min(0),
  downPayment: z.number().min(0).default(0),
  remainingAmount: z.number().min(0),
  installmentCount: z.number().int().min(1),
  description: z.string().optional(),
})

const schema = z.object({
  supplierId: z.string().min(1),
  period: z.string().min(1),
  sourceFileName: z.string().min(1),
  rows: z.array(rowSchema).default([]),
})

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('سازمان مشخص نشده', 400)

  const parsed = schema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const { supplierId, period, sourceFileName, rows } = parsed.data

  const personnelCodes = [...new Set(rows.map((r) => r.personnelCode))]
  const personnelList = await db.personnel.findMany({
    where: { ...(organizationId ? { organizationId } : {}), personnelCode: { in: personnelCodes } },
    select: { id: true, personnelCode: true },
  })
  const personnelMap = new Map(personnelList.map((p) => [p.personnelCode, p.id]))

  let successCount = 0
  let failureCount = 0
  const failures: string[] = []

  await ensureInstallmentSchemaCompat()

  await db.$transaction(async (tx) => {
    for (const row of rows) {
      const personnelId = personnelMap.get(row.personnelCode)
      if (!personnelId) {
        failureCount++
        failures.push(`کد پرسنلی ${row.personnelCode} یافت نشد`)
        continue
      }

      try {
        const { installmentValue, monthAmount } = calcInstallmentBreakdown(
          row.remainingAmount,
          row.installmentCount,
        )

        await tx.installment.create({
          data: {
            organizationId,
            personnelId,
            supplierId,
            invoiceNumber: row.invoiceNumber,
            invoiceDate: new Date(row.invoiceDate),
            totalAmount: row.totalAmount,
            downPayment: row.downPayment,
            remainingAmount: row.remainingAmount,
            installmentCount: row.installmentCount,
            installmentValue,
            monthAmount,
            description: row.description || null,
            createdById: user.id,
          },
        })
        successCount++
      } catch {
        failureCount++
        failures.push(`فاکتور ${row.invoiceNumber} خطا داشت`)
      }
    }

    await tx.supplierImport.create({
      data: {
        organizationId,
        supplierId,
        period,
        sourceFileName,
        rowCount: rows.length,
        successCount,
        failureCount,
        notes: failures.length ? failures.slice(0, 10).join(' | ') : null,
      },
    })
  })

  return NextResponse.json({ success: true, data: { rowCount: rows.length, successCount, failureCount, failures } }, { status: 201 })
}
