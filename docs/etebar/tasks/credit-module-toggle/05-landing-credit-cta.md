## کارت ۰۵ — دکمهٔ سوم هیرو برای واردشده

`agent:` impl-build · `commit:` `feat(etebar):`
`paths:`
- `apps/etebar/app/api/session/landing/route.ts` (فقط افزودن فیلد `credit`)
- `apps/etebar/app/(landing)/components/session/hero-session.tsx` (فقط افزودن دکمهٔ سوم)
- `apps/etebar/app/(landing)/components/hero.tsx` (فقط عبور رشته‌های تازه به‌عنوان prop)
- `apps/etebar/config/landing.ts` (فقط افزودن بلوک `session.credit` + تایپش)

> ⛔ **پیش‌شرط واگذاری (مهم‌ترین بند این کارت):** هر چهار مسیر بالا مال بستهٔ `landing-session`
> هستند. **تا کارت‌های ۰۱، ۰۴ و ۰۵ ی آن بسته سبز نشده‌اند، این کارت واگذار نمی‌شود**
> (`PACK.md` §۵). اگر فایل `app/(landing)/components/session/hero-session.tsx` وجود ندارد،
> یعنی پیش‌شرط برقرار نیست — کار را شروع نکن و به مدیر بگو.

`copy:`
- قرارداد payload و قاعدهٔ کمینه‌سازی داده: `docs/etebar/tasks/landing-session/PACK.md` §۷ —
  همان `SessionAreaEnvelope<LandingShareState>` که کارت ۰۱ آن بسته ساخته. این کارت **یک فیلد
  اضافه می‌کند**، شکل پاکت را عوض نمی‌کند.
- محاسبهٔ اعتبار: **تابع موجود** `getCreditSummary(personnelId)` ی
  `apps/etebar/lib/utils/credit-calc.ts:64`. 🚫 فرمول اعتبار بازنویسی نشود.
- ماشین حالت: `landingCreditAction(...)` ی کارت ۰۰ (`lib/credit-module/rules.ts`) — جدول
  `PACK.md` §۴ از قبل در آن پیاده شده؛ این‌جا فقط ورودی‌هایش ساخته می‌شود.
- ظاهر دکمه: همان `button.tsx` ی داخل `session/` که کارت ۰۴ ی بستهٔ لندینگ ساخته
  (مبدأ `primitives.tsx:80-91`). دکمهٔ سوم `variant="onDark"` و `size="lg"`.
- دکمهٔ «به‌زودی» ی غیرقابل‌کلیک: الگوی `CtaButton` در `primitives.tsx` برای `cta.soon` —
  یک `<span>` با `aria-disabled`، **نه `<a>`**. همان رفتار را در جزیره تکرار کن (ایمپورت
  `CtaButton` از کلاینت ممنوع است، چون فایلش `@/config/landing` را می‌آورد).

`spec:` `PACK.md` §۴ (ماشین حالت) · §۷ (رشته‌ها) · `landing-session/PACK.md` §۷ و §۱۰

`must:`
- **endpoint:** فیلد تازه روی `LandingShareState`:
  ```ts
  credit: { enabled: false } | { enabled: true; action: LandingCreditAction }
  ```
  `enabled` = `await isCreditModuleEnabled()`. خاموش ⇒ **هیچ پرس‌وجوی اعتباری زده نشود**
  (`getCreditSummary` صدا زده نشود) — پیش‌فرض خاموش است و این مسیر داغ لندینگ است.
- روشن **و** `member === true` ⇒ ورودی‌های `landingCreditAction` این‌طور ساخته شوند:
  ```ts
  const latest = await db.creditRequest.findFirst({ where: { personnelId, status: 'APPROVED' }, orderBy: { approvedAt: 'desc' }, select: { id: true } })
  const open   = await db.creditRequest.count({ where: { personnelId, status: { in: ['PENDING', 'FINANCIAL_REVIEW'] } } })
  const summary = latest ? await getCreditSummary(personnelId) : null
  ```
  و `landingCreditAction({ latestApprovedExists: !!latest, availableCredit: summary?.availableCredit ?? 0, hasOpenRequest: open > 0 })`.
- روشن و `member === false` ⇒ `{ enabled: true, action: 'REQUEST' }`؟ **نه.** سعید گفت «هم
  سهامداران و هم پرسنل سازمان» ⇒ ملاک همان ملاک عضویت لندینگ است (اتصال حساب به `Personnel`).
  غیرعضو ⇒ `{ enabled: false }` و دکمهٔ سوم اصلاً رندر نشود.
- 🔴 **هیچ عددی به کلاینت نرود** — نه `availableCredit`، نه `monthlyLimit`، نه `currentDebt`،
  نه تعداد اقساط، نه تاریخ. فقط `enabled` و `action`. (همان خط سرخ `landing-session` §۷.)
- 🔴 **هیچ متن منفی** (قاعدهٔ `landing-session` §۱۰ بند ۱): «سقف اعتبار شما پر است» ننویس —
  همان حالت دکمه‌اش «نمایش اقساط» است و بس.
- **هیرو:** دکمهٔ سوم **فقط در هیرو** (هدر جا ندارد — `header-session.tsx` را باز هم نکن).
  - `credit.enabled === false` ⇒ دکمهٔ غیرقابل‌کلیک با متن `session.credit.disabled`
    («سامانه اعتبار — به‌زودی») و نشان «به‌زودی» — **رفتار امروز، عیناً**.
  - `credit.enabled === true` ⇒ یکی از چهار دکمهٔ جدول `PACK.md` §۷ بر اساس `action`.
  - ترتیب دکمه‌ها در هیرو: «خرید سهام» (اگر هست) ⇒ «ورود به پیشخوان» ⇒ **دکمهٔ اعتبار**.
    در حالت دوره‌ی بسته: «ورود به پیشخوان» ⇒ «گزارش تعاونی» ⇒ دکمهٔ اعتبار.
- دکمهٔ دوم **مهمان** (`CREDIT_MEMBERSHIP_CTA`، «عضویت در سامانه اعتبار») در `config/landing.ts`
  **دست نخورد** — آن مال بازدیدکنندهٔ خارج‌شده است و این کارت فقط حالت واردشده را عوض می‌کند.
- `config/landing.ts`: بلوک `session.credit` با **پنج** کلید جدول §۷ + تایپشان در
  `LandingContent`. بالای چهار کلید فعال عیناً این کامنت:
  `// مقصدها امروز صفحه‌ی مدیریتی‌اند؛ صفحه‌ی اعتبار عضومحور وجود ندارد — PACK.md سؤال باز ۳`
- `hero.tsx`: رشته‌ها به‌صورت prop از سرور به `<HeroSession>` بروند (`@/config/landing` در جزیره
  ایمپورت نشود — قاعدهٔ `landing-session` §۴). کلاس‌های `ENTER` و انیمیشن‌ها دست نخورند.
- RTL: `ps-`/`pe-`/`ms-`/`me-`. ارقام فارسی لازم نیست (هیچ عددی نشان داده نمی‌شود).
- ⛔ **مرورگر نه.**

`test:` host (`PORT=4100 ETEBAR_KYC_PROVIDER=mock pnpm dev:etebar`)
```bash
cd /home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7
pnpm --filter @atlas/etebar typecheck
curl -s http://localhost:4100/ | grep -c 'سامانه اعتبار'     # دکمهٔ مهمان سر جایش است
```
با کلاس `Client` (`apps/etebar/scripts/e2e-phase-a/lib.mjs`) برای یک **عضو** وارد شو و
`GET /api/session/landing` را در هر دو حالت کلید بگیر. چهار حالت `action` را با SQL بساز —
روی یک پرسنل آزمایشی، و **هر تغییری را برگردان** (مقدار قبلی را اول بخوان و نقل کن):
```sql
-- حالت REQUEST: هیچ CreditRequest ی نداشته باشد
select count(*) from "CreditRequest" where "personnelId" = '<id>';
-- حالت FOLLOW_UP: یک ردیف PENDING
-- حالت PURCHASE / INSTALLMENTS: یک ردیف APPROVED با monthlyLimit بزرگ / صفر
```
```bash
grep -cE 'availableCredit|monthlyLimit|currentDebt' /tmp/etb-credit-05.json   # انتظار: ۰
```
`pass:`
۱. کلید **خاموش** ⇒ پاسخ endpoint فیلد `"credit":{"enabled":false}` دارد و **هیچ** کلید
   `action` ی ندارد؛ و در لاگ dev هیچ پرس‌وجوی `CreditRequest` ی زده نشده.
۲. کلید **روشن** ⇒ برای هر چهار حالت ساخته‌شده، `action` دقیقاً `REQUEST` / `FOLLOW_UP` /
   `PURCHASE` / `INSTALLMENTS` است (چهار بدنهٔ JSON در گزارش نقل شود).
۳. `grep -cE 'availableCredit|monthlyLimit|currentDebt'` روی هر چهار پاسخ ⇒ **۰**.
۴. `typecheck` صفر خطا، داده‌های آزمایشی برگشته، کلید در پایان **خاموش**.
۵. `git status --short` فقط همان چهار مسیر.
