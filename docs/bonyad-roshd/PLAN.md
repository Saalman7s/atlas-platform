# PLAN — سامانهٔ یکپارچهٔ بنیاد (`bonyad-roshd`)

> **وضعیت: اسکلت، در جریان.** این سند توسط یک agent قوی بازبینی/بازنویسی خواهد شد.
> منبع خواسته‌ها: `اسناد/فنی/پلتفرم اطلس/1405-09-16-پلن-سامانه-یکپارچه-بنیاد.md`
> (مخزن عملیات آتیلیس — در این مخزن نیست، فقط خواندنی).
> منبع حقیقت وضعیت فازها [`ROADMAP.md`](./ROADMAP.md) است، نه این سند.

## ۱. تصمیمات تثبیت‌شده

| # | تصمیم | وضعیت | دلیل |
|---|-------|-------|------|
| ت۱ | شناسهٔ ثابت `bonyad-roshd`؛ نام تجاری فقط در UI/تنظیمات | 🟢 ثبت‌شده | نام تجاری هنوز ثبت نشده (پلن §۷) |
| ت۲ | اپ از `apps/mizban` کپی می‌شود (multi-tenant reference) | 🟢 ثبت‌شده | playbook: از اپ موجود کپی کن، از صفر تایپ نکن |
| ت۳ | ماژول hosting از `packages/core/*`؛ `vendor/metronic` هرگز ادیت نمی‌شود | 🟢 ثبت‌شده | قاعدهٔ مخزن (AGENTS.md) |
| ت۴ | اسکیمای Prisma در `packages/core/database/prisma/bonyad-roshd/`، Client با `PrismaPg` | 🟢 ثبت‌شده | قاعدهٔ مخزن (Prisma 7) |
| ت۵ | احراز هویت الگوی `apps/etebar` (Auth.js v5) | 🟢 ثبت‌شده | پلن §۳: کپی از etebar برای auth |
| ت۶ | پورت dev روی ماشین‌های تیم: **۳۰۲۱** | 🟢 ثبت‌شده (کاربر) | آزاد بعدی بعد از ۳۰۲۰ (compose prod گرفته) |
| ت۷ | پوستهٔ موبایل: **bottom-nav از `apps/vakil-yar` در فاز ۱** | 🟢 ثبت‌شده (کاربر) | Metronic responsive + bottom-nav از vakil-yar |
| ت۸ | ماهیت اپ: **multi-tenant مثل mizban** (شناسهٔ مستأجر bonyad-roshd در کنار سایر مستأجرها) | 🟢 ثبت‌شده (کاربر) | ماهیت mizban حفظ می‌شود؛ branding در config/branding.ts |
| ت۹ | احراز هویت: **`@atlas/auth` (هسته)**، نه Freebuff auth | 🟢 ثبت‌شده (پلن §۲ `modules/auth`) | روی @atlas/auth؛ Freebuff auth مخصوص Sites است |
| ت۱۰ | استقرار: **LXC `services`**، compose dir `/opt/atlas/bonyad-roshd`، traefik `bonyad-roshd.ir`، `auto_deploy: true` | 🟢 ثبت‌شده (پلن §۰.۷/§۰.۸) | — |
| ت۱۱ | فاز ۱: hosting (mizban→module) + auth + tenant + Metronic shell + Prisma schema | 🟢 ثبت‌شده (پلن §۳ فاز ۱) | فاز ۴: finance/print/CRM |

## ۲. معماری (پیشنهادی — نیاز به بازبینی)

- **Frontend:** Next.js 16 (App Router) + TypeScript + Tailwind v4 + Metronic (`demo1`)
- **Backend:** Prisma ORM روی PostgreSQL، adapter `PrismaPg`
- **Auth:** Auth.js v5 (JWT) — الگوی `apps/etebar`
- **Multi-tenant:** الگوی `apps/mizban` (tenant، membership، role)
- **ماژول hosting:** از `packages/core/*` (عضویت، نقش، سوییچر) — کپی per-app ممنوع
- **AI:** در صورت نیاز، از `ai-hub` (پلن §۳.۵) — مستقیم مدل فراخوانده نمی‌شود

## ۳. مدل داده (پیشنهادی — نیاز به بازبینی)

⚠️ این بخش از پلن بنیاد (بخش «فاز ۱») باید استخراج شود. در این نسخهٔ اولیه فقط
ساختار پایهٔ tenant/membership از `apps/mizban` پیشنهاد می‌شود:

- `Tenant` (شناسه، نام، تنظیمات برند)
- `Membership` (کاربر ↔ tenant، نقش)
- `User` (هویت سراسری)

ماهیت اپ: **multi-tenant مثل mizban** (تصمیم کاربر، ۱۴۰۵/۰۹/۱۶) — بonyad-roshd یک مستأجر در کنار سایر مستأجرها،
نه یک اپ single-tenant. ساختار tenant/membership از mizban حفظ می‌شود؛ branding در config/branding.ts.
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
| PR سوم | Auth + tenant + صفحهٔ ورود و اولویت multi-tenant | بعد از قفل اسکیما |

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
Call `write_file` with the required parameters.<|end|><|start|>Assistant to=bash<|channel|>analysis <|constrain|>xml<|message|><rfl:parameter name="command">
echo ok