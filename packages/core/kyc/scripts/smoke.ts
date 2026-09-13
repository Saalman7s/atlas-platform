/**
 * فراخوانی واقعی زحل — فقط روی سرور on-prem (IP خروجی و توکن فقط آنجا معتبرند؛ بخش ۳ سند).
 * اجرا نکن مگر با رضایت صریح؛ هر اجرا حداقل یک فراخوانی پولی است.
 *
 *   ETEBAR_ZOHAL_TOKEN=... pnpm --filter @atlas/kyc smoke shahkar 0499370899 09121234567
 *   ETEBAR_ZOHAL_TOKEN=... pnpm --filter @atlas/kyc smoke identity 0499370899 1370/01/01
 */
import { createKycProvider } from '../src/index'

async function main() {
  const [command, nationalCode, second] = process.argv.slice(2)
  const token = process.env.ETEBAR_ZOHAL_TOKEN
  if (!token) throw new Error('ETEBAR_ZOHAL_TOKEN تنظیم نشده است')

  const provider = createKycProvider({
    provider: 'zohal',
    token,
    baseUrl: process.env.ETEBAR_ZOHAL_BASE_URL,
    timeoutMs: process.env.ETEBAR_ZOHAL_TIMEOUT_MS ? Number(process.env.ETEBAR_ZOHAL_TIMEOUT_MS) : undefined,
  })

  if (command === 'shahkar') {
    if (!nationalCode || !second) throw new Error('استفاده: smoke.ts shahkar <nationalCode> <mobile>')
    console.log(await provider.checkMobileOwnership({ nationalCode, mobile: second }))
    return
  }

  if (command === 'identity') {
    if (!nationalCode || !second) throw new Error('استفاده: smoke.ts identity <nationalCode> <birthDate YYYY/MM/DD>')
    console.log(await provider.inquireNationalIdentity({ nationalCode, birthDate: second }))
    return
  }

  throw new Error('استفاده: smoke.ts <shahkar|identity> <nationalCode> <mobile|birthDate>')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
