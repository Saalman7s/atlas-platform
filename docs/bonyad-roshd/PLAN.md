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
| ت۶ | پورت dev `3019`؟ | 🔴 باز | باید با compose dev موجود چک شود (سؤال Q3) |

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

سؤالات باز: آیا bonyad-roshd یک tenant واحد است یا multi-tenant (مثل mizban)؟
پلن بنیاد می‌گوید «tenant یکپارچه» — احتمالاً single-tenant با چند «محیط کاری».
این باید قبل از اسکیما قفل شود (سؤال Q1).

## ۴. ریسک‌ها

| ریسک | تخفیف |
|------|-------|
| کپی از mizban بدون بررسی وابستگی‌ها | `pnpm typecheck` + `build` بعد از کپی |
| Prisma client تولید نشده → typecheck می‌شکند | گام ۰: `db:generate:all` (تأییدشده) |
| نام تجاری نهایی تغییر می‌کند | branding در `config/branding.ts` ایزوله (الگوی payroll) |
| Metronic layout انتخاب نشده | `demo1` — همان etebar/mizban/payroll/vakil-yar |

## ۵. سؤالات باز (برای agent قوی — حل شود قبل از اسکیما)

- **Q1 (multi- vs single-tenant):** آیا `bonyad-roshd` یک tenant واحد است یا multi-tenant مثل mizban؟
  پلن بنیاد می‌گوید «tenant یکپارچه» — نیاز به تأیید.
- **Q2 (نام تجاری):** نام نهایی چیست؟ تا ثبت نشده، شناسهٔ `bonyad-roshd` ثابت می‌ماند.
- **Q3 (پورت dev):** کدام پورت آزاد است؟ compose dev ۳۰۰۲–۳۰۰۹ و ۳۰۱۱؛ vakil-yar ۳۰۱۰؛
  شبک ۳۰۱۵؛ smart-org ۳۰۱۹. آزاد بعدی ۳۰۲۱ است (بررسی شود).
- **Q4 (فیچرهای فاز ۱):** کدام فیچرها از پلن بنیاد (بخش «فاز ۱») در اسکلت اولیه لازم‌اند؟
  لیست کامل در پلن بنیاد §۵/§۶ (کارت‌های BNY-01..08).
- **Q5 (auth):** Auth.js v5 (etebar) یا Freebuff auth (`@freebuff/auth`)? پلتفرم هر دو را دارد.
- **Q6 (استقرار):** LXC `services` (192.168.254.70)؟ پورت؟ compose dir؟ (پلن §۰.۷)
- **Q7 (موبایل):** آیا bottom-nav از `apps/vakil-yar`/`shaback` لازم است؟

## ۶. مراحل پیشنهادی (اسکلت)

1. کپی `apps/mizban` → `apps/bonyad-roshd`، تغییر نام پکیج به `@atlas/bonyad-roshd`
2. branding در `config/branding.ts` (الگوی payroll)
3. health route از `apps/etebar` (۴ خط)
4. Prisma schema در `packages/core/database/prisma/bonyad-roshd/` + `prisma.config.bonyad-roshd.ts`
5. `db:generate:bonyad-roshd` به `db:generate:all` در `packages/core/database/package.json`
6. `pnpm install` (روی هاست) + `pnpm --filter @atlas/database db:generate:all`
7. `pnpm typecheck` سبز + `pnpm --filter @atlas/bonyad-roshd build`
8. PR اول: اسکلت + پلن کوتاه (`docs/bonyad-roshd/PLAN.md`)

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