/**
 * Provider تکی احراز هویت اعتبار (سند IDENTITY_VERIFICATION.md §۷.۲) — الگوی `lib/sms.ts`.
 * پیش‌فرض `zohal`؛ فقط با `ETEBAR_KYC_PROVIDER=mock` صریح در dev استفاده می‌شود.
 */
import { createKycProvider } from '@atlas/kyc'
import type { KycProvider } from '@atlas/kyc'
import { db } from '@/lib/db'

let cached: KycProvider | null = null

export function getKycProvider(): KycProvider {
  if (cached) return cached

  if (process.env.ETEBAR_KYC_PROVIDER === 'mock') {
    cached = createKycProvider({
      provider: 'mock',
      resolvePerson: async (nationalCode) => {
        const personnel = await db.personnel.findFirst({
          where: { nationalCode, deletedAt: null },
          select: { firstName: true, lastName: true, fatherName: true },
        })
        return personnel
          ? { nationalCode, firstName: personnel.firstName, lastName: personnel.lastName, fatherName: personnel.fatherName }
          : null
      },
    })
    return cached
  }

  const token = process.env.ETEBAR_ZOHAL_TOKEN
  if (!token) throw new Error('ETEBAR_ZOHAL_TOKEN تنظیم نشده است')

  cached = createKycProvider({
    provider: 'zohal',
    token,
    baseUrl: process.env.ETEBAR_ZOHAL_BASE_URL,
    timeoutMs: process.env.ETEBAR_ZOHAL_TIMEOUT_MS ? Number(process.env.ETEBAR_ZOHAL_TIMEOUT_MS) : undefined,
  })
  return cached
}
