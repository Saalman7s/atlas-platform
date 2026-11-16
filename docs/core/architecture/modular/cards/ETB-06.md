## ETB-06 — ماژول مرزی `apps/etebar/lib/deduction/` (موج ۳، کارت اول)
`agent:` impl-build · `commit:` `refactor(etebar):` · موج ۳
`paths:` `apps/etebar/lib/deduction/**` (تازه) · `apps/etebar/lib/utils/{credit-calc,installment-calc,purchase-calc,billing-period,billing-period-server}.ts` · `apps/etebar/lib/credit-module/rules.ts` · `apps/etebar/app/api/installments/settlement/**` · `apps/etebar/app/api/session/landing/route.ts`
`spec:` `../../MODULES.md` §د (عملیات و وضعیت‌ها) · `../PILOT_ETEBAR.md` §۳ موج ۳ و §۴

سنجیده (۱۴۰۵/۰۸/۲۵): ۴۶ فایل etebar مستقیم `prisma.{installment,purchaseRequest,creditRequest,payrollExport,billingPeriodClosure,supplierSettlement,introduction}` را صدا می‌زنند (`purchase-requests` ۸، `installments` ۵، `introductions` ۴، `credits` ۴، …). `getCreditSummary()` در ۷ فایل مصرف می‌شود. هدف موج ۳: **تنها `lib/deduction/**` به این جدول‌ها دست بزند**، بی تغییر رفتار، تا موج ۴/۵ فقط پیاده‌سازی پشت همین مرز عوض شود.

`must:`
- `lib/deduction/index.ts` با توابعی هم‌نام عملیات قرارداد: `getPayerCredit(orgId, personnelId)` (= `getCreditSummary` امروز)، `createMandate`، `approveMandate`، `rejectMandate`، `cancelMandate`، `getMandate`، `listMandates`، و سمت کارفرما `buildPeriodExport(orgId, period)` و `recordPeriodExport`. ورودی/خروجی با تایپ‌های `lib/deduction/types.ts` (نگاشت وضعیت MODULES §د-۲)، **نه** تایپ Prisma.
- این کارت فقط سه مصرف‌کننده را مهاجرت می‌دهد تا مرز در عمل آزموده شود: `app/api/installments/settlement/**` (خروجی Excel)، `app/api/session/landing/route.ts` و `lib/utils/credit-calc.ts` (که پوشش `getPayerCredit` می‌شود و نامش برای ۶ مصرف‌کننده‌ی دیگر می‌ماند).
- محاسبه‌ی دوره‌ی جلالی که در route ی settlement inline است (`(year-1400)*12+month`) به `lib/deduction/period.ts` برود.
- ستون‌های Excel و نام برگه («کسر از حقوق») بایت‌به‌بایت یکی بمانند.
- بقیه‌ی ۴۶ فایل در کارت‌های ETB-07 (`app/api/**`) و ETB-08 (`app/dashboard/**`، `lib/dashboard/**`، `profit-loss`) — ARC پس از `outcome:` این کارت می‌نویسدشان.

`test:`
```bash
cd /home/saeed/projects/atlas-platform/apps/etebar && ../../node_modules/.bin/tsc --noEmit; echo "etebar=$?"
node_modules/.bin/vitest run; echo "vitest=$?"
cd /home/saeed/projects/atlas-platform && git grep -lE "(prisma|db|tx)\.(installment|purchaseRequest|creditRequest|payrollExport|billingPeriodClosure|supplierSettlement|introduction)\b" -- apps/etebar | grep -v "lib/deduction/" | wc -l   # پیش از کارت 46؛ باید کم شده باشد و هیچ‌کدام از سه مسیر کارت در فهرست نباشد
```
پاس = tsc صفر، vitest بی شکست تازه، سه مسیر کارت از فهرست grep بیرون. خروجی Excel یک دوره‌ی dev پیش و پس از کارت با `cmp` یکی (در `outcome:` بنویس کدام دوره).

`outcome:` ≤۶ خط: امضای توابع، عدد grep پس از کارت، نتیجه‌ی `cmp`.
