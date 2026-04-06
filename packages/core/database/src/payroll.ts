import { PrismaClient as PayrollPrismaClient } from '@prisma/payroll-client'

const globalForPayroll = globalThis as unknown as { payrollPrisma: PayrollPrismaClient | undefined }

export const payrollPrisma =
  globalForPayroll.payrollPrisma ??
  new PayrollPrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  })

if (process.env.NODE_ENV !== 'production') globalForPayroll.payrollPrisma = payrollPrisma

export * from '@prisma/payroll-client'
