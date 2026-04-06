import { PrismaClient as EtebarPrismaClient } from '@prisma/etebar-client'
import { PrismaClient as PayrollPrismaClient } from '@prisma/payroll-client'

// ── Etebar DB client ──────────────────────────────────────
const globalForEtebar = globalThis as unknown as { etebarPrisma: EtebarPrismaClient | undefined }

export const etebarPrisma =
  globalForEtebar.etebarPrisma ??
  new EtebarPrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  })

if (process.env.NODE_ENV !== 'production') globalForEtebar.etebarPrisma = etebarPrisma

// ── Payroll DB client ─────────────────────────────────────
const globalForPayroll = globalThis as unknown as { payrollPrisma: PayrollPrismaClient | undefined }

export const payrollPrisma =
  globalForPayroll.payrollPrisma ??
  new PayrollPrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  })

if (process.env.NODE_ENV !== 'production') globalForPayroll.payrollPrisma = payrollPrisma

// ── Legacy alias (backward compat — etebar apps) ──────────
export const prisma = etebarPrisma

export * from '@prisma/etebar-client'
