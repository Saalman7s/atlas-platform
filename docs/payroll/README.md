# سامانه فیش حقوقی آنلاین پرسنل (Payroll)

پلتفرم متمرکز برای مدیریت و توزیع آنلاین فیش‌های حقوقی پرسنل شرکت‌های پیمانکاری — جایگزین فرآیند دستی اکسل، با ورود پرسنل از طریق OTP پیامکی.

## اجزا

| بخش | مسیر | تکنولوژی |
|-----|------|----------|
| اپلیکیشن | `apps/payroll` | Next.js, Tailwind, Metronic |
| Schema | `packages/core/database/prisma/payroll/` | Prisma (shared) |

## Dev Setup

```bash
pnpm install
pnpm dev:payroll
```

**پس از تغییر schema** → راهنمای مشترک: [`docs/core/DATABASE_MIGRATIONS.md`](../core/DATABASE_MIGRATIONS.md) (با `<app>` = `payroll`)

## مستندات

| فایل | محتوا |
|------|-------|
| [`PROJECT_CONTEXT.md`](./PROJECT_CONTEXT.md) | هدف، ذی‌نفعان، ارزش‌های کلیدی |
| [`CHANGELOG.md`](./CHANGELOG.md) | تاریخچه تغییرات |
| [`tasks/`](./tasks/) | پلن MVP، V2، تسک‌های باقی‌مانده |
| [`deployment/CHECKLIST.md`](./deployment/CHECKLIST.md) | چک‌لیست استقرار |
| [`features/SMS_INTEGRATION.md`](./features/SMS_INTEGRATION.md) | یکپارچه‌سازی پیامک (OTP) |
| [`data-samples/`](./data-samples/) | نمونه فایل‌های اکسل فیش حقوقی |
