## ETB-05 — هسته‌ی `@atlas/shares` (منطق خالص سهام)
`agent:` impl-build · `commit:` `feat(shares):` · موج ۲ (پس از ETB-04)
`paths:` `packages/features/shares/**` (تازه) · `apps/etebar/lib/utils/shares.ts` · `apps/etebar/lib/personnel/share-{eligibility,eligibility-messages,plan-state,purchase-rules}.ts` · `apps/etebar/lib/shares/{receipt,cooperative-export,share-settings}.ts` (فقط بخش خالص) · `apps/etebar/lib/adapters/shares.ts` (تازه) · `apps/etebar/{package.json,next.config.ts,tsconfig.json}`
`spec:` FEATURE_PACKAGES §۲–§۵ (بند «`src/core` بی DOM») · `../../MODULES.md` §ب ردیف سهام و «احراز هویت اعضا» · `docs/etebar/` اسناد سهام (SHAREHOLDER_REGISTER)

سنجیده (۱۴۰۵/۰۸/۲۵): منطق سهام در ~۲۵ فایل `lib/` است و با `lib/identity/{status,settings}.ts`، `lib/personnel/profile-confirmation.ts` و `Personnel.rosterStatus` جفت شده. سهام هیچ وابستگی به کسر از حقوق ندارد.

`must:`
- **فقط منطق خالص** به `packages/features/shares/src/core/` برود: قواعد خرید و سقف (`purchase-rules`)، وضعیت طرح (`plan-state`)، شرایط واجد بودن (`share-eligibility` + پیام‌ها)، شماره‌ی عضویت (`formatMembershipNumber`، `SHARE_SERIAL_PREFIX`)، محاسبه‌ی رسید. بی Prisma، بی `next/*`، بی `@/`.
- هر داده‌ی بیرونی از راه `SharesAdapter` (`src/adapter.ts`): مثلاً `isIdentityCurrent(personnelId)`، `isMobileCurrent`، `getRosterStatus`، `getShareSettings(orgId)`. پیاده‌سازی در `apps/etebar/lib/adapters/shares.ts` با همان توابع امروز `lib/identity`.
- فایل‌های قدیمی `lib/` اپ یا حذف، یا پوشش یک‌خطی با **همان نام صادرشده** (مصرف‌کننده‌ها در `app/api/shares/**` و صفحه‌ها در این کارت دست نمی‌خورند).
- route ها، زیبال، پیامک (`purchase-sms`، `remind-sms`)، reconcile و `identity-batch` در اپ می‌مانند (کارت بعد).
- تست‌های موجود `*.spec.ts` این فایل‌ها با منطق به پکیج بروند و سبز بمانند.
- `stability: "experimental"`؛ `messages/` فقط اگر متن از core بیرون آمد.

`test:`
```bash
cd /home/saeed/projects/atlas-platform/apps/etebar && ../../node_modules/.bin/tsc --noEmit; echo "etebar=$?"
cd /home/saeed/projects/atlas-platform && git grep -nE "from '(@/|next/|@prisma)" -- packages/features/shares/src   # باید خالی
cd apps/etebar && node_modules/.bin/vitest run   # همه سبز (یا همان شکست‌های پیش از کارت، فهرست‌شده)
```
پاس = tsc صفر، grep خالی، vitest بی شکست تازه.

`outcome:` ≤۶ خط: امضای `SharesAdapter`، فایل‌هایی که پوشش شدند، آنچه در اپ ماند.
