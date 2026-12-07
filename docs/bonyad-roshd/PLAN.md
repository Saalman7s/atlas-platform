# PLAN — سامانهٔ یکپارچهٔ بنیاد (`bonyad-roshd`)

> **وضعیت: اسکلت آماده؛ پورت اولیهٔ میزبان در حال پیاده‌سازی.**
> منبع خواسته‌ها: `اسناد/فنی/پلتفرم اطلس/1405-09-16-پلن-سامانه-یکپارچه-بنیاد.md`
> (مخزن عملیات آتیلیس — در این مخزن نیست، فقط خواندنی).
> منبع حقیقت وضعیت فازها [`ROADMAP.md`](./ROADMAP.md) است، نه این سند.

## ۱. تصمیمات تثبیت‌شده

| # | تصمیم | وضعیت | دلیل |
|---|-------|-------|------|
| ت۱ | شناسهٔ ثابت `bonyad-roshd`؛ نام تجاری فقط در UI/تنظیمات | 🟢 ثبت‌شده | نام تجاری هنوز ثبت نشده (پلن §۷) |
| ت۲ | اپ از `apps/mizban` کپی می‌شود (multi-tenant reference) | 🟢 ثبت‌شده | playbook: از اپ موجود کپی کن، از صفر تایپ نکن |
| ت۳ | ماژول محصولی hosting در `packages/features/hosting`؛ primitiveهای عمومی در core؛ `vendor/metronic` هرگز ادیت نمی‌شود | 🟢 اصلاح‌شده | قرارداد `docs/core/architecture/FEATURE_PACKAGES.md`؛ هسته قفل است |
| ت۴ | اسکیمای Prisma در `packages/core/database/prisma/bonyad-roshd/`، Client با `PrismaPg` | 🟢 ثبت‌شده | قاعدهٔ مخزن (Prisma 7) |
| ت۵ | احراز هویت `@atlas/auth` بر پایهٔ NextAuth 4 | 🟢 ثبت‌شده | الگوی `apps/etebar`؛ session از JWT |
| ت۶ | پورت dev روی ماشین‌های تیم: **۳۰۲۱** | 🟢 ثبت‌شده (کاربر) | آزاد بعدی بعد از ۳۰۲۰ (compose prod گرفته) |
| ت۷ | پوستهٔ موبایل: **bottom-nav از `apps/vakil-yar` در فاز ۱** | 🟢 ثبت‌شده (کاربر) | Metronic responsive + bottom-nav از vakil-yar |
| ت۸ | ماهیت اپ: **multi-tenant مثل mizban**؛ کاربر می‌تواند عضو چند سازمان باشد | 🟢 ثبت‌شده (کاربر) | عضویت‌ها per-organization هستند؛ branding در config/branding.ts |
| ت۹ | احراز هویت: **`@atlas/auth` (هسته)**، نه Freebuff auth | 🟢 ثبت‌شده (پلن §۲ `modules/auth`) | روی @atlas/auth؛ Freebuff auth مخصوص Sites است |
| ت۱۰ | استقرار: **LXC `services`**، compose dir `/opt/atlas/bonyad-roshd`، traefik `bonyad-roshd.ir`، `auto_deploy: true` | 🟢 ثبت‌شده (پلن §۰.۷/§۰.۸) | — |
| ت۱۱ | فاز ۱: hosting (mizban→module) + auth + tenant + Metronic shell + Prisma schema | 🟢 ثبت‌شده (پلن §۳ فاز ۱) | فاز ۴: finance/print/CRM |

## ۲. معماری (پیشنهادی — نیاز به بازبینی)

- **Frontend:** Next.js 16 (App Router) + TypeScript + Tailwind v4 + Metronic (`demo1`)
- **Backend:** Prisma ORM روی PostgreSQL، adapter `PrismaPg`
- **Auth:** NextAuth 4 (JWT) از `@atlas/auth` — الگوی `apps/etebar`
- **Multi-tenant:** `@atlas/hosting` با `OrganizationMembership` و نقشِ مختص سازمان؛ adapter اپ مرز session/Prisma است
- **ماژول hosting:** استخراج قابلیت‌های مشترک از `apps/mizban` به `packages/features/hosting` با adapter اپ؛ کپی per-app ممنوع. جزئیات و مرز فاز اول در [`features/hosting-port.md`](./features/hosting-port.md).
- **AI:** در صورت نیاز، از `ai-hub` (پلن §۳.۵) — مستقیم مدل فراخوانده نمی‌شود

## ۳. مدل داده (پیشنهادی — نیاز به بازبینی)

⚠️ این بخش از پلن بنیاد (بخش «فاز ۱») باید استخراج شود. در این نسخهٔ اولیه فقط
ساختار `Organization` بنیاد حفظ می‌شود و عضویت چندسازمانی با مدل زیر پیاده می‌شود:

- `Organization` (هویت سازمان و تنظیمات پایه)
- `OrganizationMembership` (کاربر ↔ سازمان، نقش و وضعیت فعال)
- `User` (هویت سراسری)

ماهیت اپ: **multi-tenant مثل mizban** (تصمیم کاربر، ۱۴۰۵/۰۹/۱۶). `User.organizationId` به‌عنوان سازمان پیش‌فرض/سازگاری باقی می‌ماند؛ عضویت‌های authoritative در `OrganizationMembership` ذخیره می‌شوند. نقش از عضویت جاری خوانده می‌شود و درخواست تعویض سازمان در JWT callback سمت سرور اعتبارسنجی می‌شود. branding در config/branding.ts.
(پلن §۰/§۲ «tenant یکپارچه» را پیشنهاد کرده بود؛ کاربر multi-tenant را انتخاب کرد.)

## ۴. ریسک‌ها

| ریسک | تخفیف |
|------|-------|
| کپی از mizban بدون بررسی وابستگی‌ها | `pnpm typecheck` + `build` بعد از کپی |
| Prisma client تولید نشده → typecheck می‌شکند | گام ۰: `db:generate:all` (تأییدشده) |
| نام تجاری نهایی تغییر می‌کند | branding در `config/branding.ts` ایزوله (الگوی payroll) |
| Metronic layout انتخاب نشده | `demo1` — همان etebar/mizban/payroll/vakil-yar |

## ۵. سؤالات باز — حل‌شده (۱۴۰۵/۰۹/۱۶)

| Q | سؤال | پاسخ | منبع |
|---|------|------|------|
| Q1 | multi- vs single-tenant | **multi-tenant مثل mizban** | کاربر (خلاف پیشنهاد پلن §۰/§۲) |
| Q2 | نام تجاری | ثبت نشده؛ شناسهٔ `bonyad-roshd` ثابت می‌ماند | پلن §۰ |
| Q3 | پورت dev | **۳۰۲۱** | کاربر |
| Q4 | فیچرهای فاز ۱ | hosting (mizban→module) + auth + tenant + Metronic shell + Prisma schema | پلن §۳ فاز ۱ |
| Q5 | auth | **`@atlas/auth` (هسته)**، نه Freebuff auth | پلن §۲ |
| Q6 | استقرار | LXC `services`، `/opt/atlas/bonyad-roshd`، traefik `bonyad-roshd.ir`، `auto_deploy: true` | پلن §۰.۷/§۰.۸ |
| Q7 | موبایل | **bottom-nav از `apps/vakil-yar` در فاز ۱** (+ Metronic responsive) | کاربر |

> سؤالات جدید (در صورت بروز) در همین بخش اضافه شوند.

## ۶. مراحل پیشنهادی (اسکلت)

| PR | کارت‌ها | وضعیت |
|---|---|---|
| PR اول | اسناد + شاخهٔ کاری + اسکلت Next بدون فیچر میزبان | این PR |
| PR دوم | زیرساخت Docker/Compose و database | بعد از سبز شدن اسکلت |
| PR سوم | پورت feature میزبان، migration هسته و اتصال adapter بنیاد/Mizban | schema در شاخهٔ مستقل هسته؛ feature و اپ در شاخهٔ بنیاد |

فاز ۰ PR اول فقط این خروجی‌ها را شامل شود:

1. کپی پوستهٔ متریک و قراردادهای app-local از `apps/mizban`
2. `@atlas/bonyad-roshd` با پورت `3021`
3. branding یگانه در `config/branding.ts`
4. `/api/health`
5. اسکیما پایهٔ `Organization` و `User` در هسته و app-local copy همگام
6. Prisma client با adapter `PrismaPg`
7. نام/شناسهٔ تجاری در UI فقط از branding خوانده شود
8. seed اولیه فقط توسعه‌محلی؛ رمزها در env یا خروجی گارد نشده ثبت نشود

## ۷. مراجع

- پلن بنیاد: `اسناد/فنی/پلتفرم اطلس/1405-09-16-پلن-سامانه-یکپارچه-بنیاد.md`
- Playbook: `docs/core/playbook/NEW_APP.md`, `CHECKLIST.md`
- CI: `docs/core/docker/CI.md`
- مرجع multi-tenant: `apps/mizban`
- مرجع auth: `apps/etebar`
- مرجع branding: `apps/payroll/config/branding.ts`
- مرجع health route: `apps/etebar/app/api/health/route.ts`
- مرجع prisma config: `packages/core/database/prisma.config.mizban.ts`
```
