# اعتبار / credit-module-toggle — کلید «سامانه اعتبار فعال/غیرفعال» + دکمهٔ سوم هیرو

spec: این فایل (§۱ نقل سعید · §۲ تصمیم‌ها) · `docs/core/COMING_SOON.md` (سیستم مشترک «به‌زودی»)
نقشه: `docs/etebar/tasks/IMPLEMENTATION_MAP.md` · قواعد مخزن: `AGENTS.md` ریشه · قواعد UI: `docs/core/AGENT_TEMPLATE.md`
worktree: `/home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7` — شاخه `etebar/etb-m7`. `git -C` به جای دیگر **نه**.
پیشوند کامیت: در هر کارت نوشته شده.

> ⚠️ انحراف آگاهانه از `IMPLEMENTATION_MANAGEMENT.md` §۴-۰ قاعدهٔ دوم: کارت‌ها **فارسی** و در
> `NN-*.md` (نه `cards/NN.md`) — خواستهٔ صریح درخواست‌دهنده، مثل `landing-session` و `registration-v2`.

> 🔴 **قاعدهٔ مرورگر (سعید، ۱۴۰۵/۰۸/۰۹ — بودجهٔ توکن):** تست پذیرش هیچ کارتی مرورگر
> (Chrome/playwright) ندارد — فقط `typecheck`، تست واحد (vitest)، `curl`/API و SQL. **همهٔ**
> سنجش مرورگری در **یک** کارت پایانی است: [کارت ۰۷](./07-verify.md).

---

## ۱. درخواست سعید (۱۴۰۵/۰۸/۰۹، نقل مستقیم — بر هر چیزی در این بسته مقدم است)

> «چون این پنل با سامانه اعتبار هم یکپارچه هست، پس برای خرید اعتباری هم سهامداران و هم پرسنل
> سازمان می تونن برن انجام بدن و دکمه اش باید باشه … کسی که اعتبار درخواست نداده بشه درخواست
> اعتبار، برای کسی که اعتبار خرید داره، بشه خرید اعتباری، و کسی که سقف اعتبارش پر هست بشه نمایش
> اقساط. البته این برنامه اولیه هست و فعلا باید سامانه اعتبار برای همه به زودی بشه»

> «در تنظیمات سامانه برای این موضوع هم یک دکمه بگذار که در صورت نیاز به غیرفعال کردن، بشه
> غیرفعالش کرد سامانه اعتبار را و صفحاتش بشه به زودی همونطوری که هست و منوی های کناری هم … بشه
> به زودی. چون فعلا برای تعاونی فقط بخش های غیر اعتبار باید فعال باشه»

و در پاسخ به سؤال مدیر درباره‌ی نقش‌ها (همان روز):

> **غیرفعال ⇒ فقط `SUPER_ADMIN` صفحه‌ها و APIهای اعتبار را می‌بیند و استفاده می‌کند؛ هر نقش
> دیگری (شامل بقیهٔ مدیران و اعضا) حالت «به‌زودی» و APIهای بسته می‌گیرد.**

## ۲. تصمیم‌های قطعی (کارت‌ها عوضشان نمی‌کنند)

۱. **یک کلید تنظیمات، پیش‌فرض خاموش:** `creditModule.enabled = 'false'`، گروه تازهٔ
   `creditModule`. تعاونی گاز امروز اعتبار ندارد ⇒ پیش‌فرض **غیرفعال**.
۲. **قفل برای همه جز `SUPER_ADMIN`** (نقل بالا). یک تابع خالص، یک جا:
   `isCreditLockedFor(role, enabled)` ⇒ `enabled ? false : role !== 'SUPER_ADMIN'`.
   هیچ کارتی این شرط را دوباره، درجا، با `||`/`includes` نمی‌نویسد.
۳. **صفحه سر جایش می‌ماند، محتوا قفل می‌شود** — مسیر ۴۰۴ یا redirect **نمی‌شود**. جای قفل =
   یک `layout.tsx` به‌ازای هر سگمنت اعتبار (۶ فایل) که به‌جای `{children}` یک
   `<ComingSoon variant="page">` رندر می‌کند. ۲۳ صفحهٔ زیرشان با همین ۶ فایل پوشیده می‌شوند.
۴. **سایدبار از قبل «به زودی» دارد** — `components/layouts/sidebar/sidebar-menu.tsx:64`
   (`buildItemDisabled`) یک `<Badge variant="secondary">به زودی</Badge>` می‌گذارد و امروز هم
   برای همین آیتم‌های اعتبار (ردیف‌های `roles: ['PERSONNEL'], disabled: true` ی `config/menu.ts`)
   کار می‌کند. ⇒ **ساختار تازه ساخته نمی‌شود**، فقط همان مسیر برای بقیهٔ نقش‌ها هم فعال می‌شود.
۵. **سامانهٔ مشترک «به‌زودی» = `@atlas/ui`** (`docs/core/COMING_SOON.md`). `ComingSoon`,
   `ComingSoonBadge` از `@atlas/ui` می‌آیند (سنجیده: `packages/core/ui/index.ts:63`؛ اعتبار از
   قبل `"@atlas/ui": "workspace:*"` دارد). **کپی یا بازسازی ممنوع.**
۶. **دکمهٔ سوم هیرو** روی لندینگ، فقط برای واردشده. غیرفعال ⇒ «سامانه اعتبار — به‌زودی»
   (غیرقابل‌کلیک، مثل امروز). فعال ⇒ یکی از سه دکمه بر اساس وضعیت اعتبار فرد (§۴).
۷. **هیچ migration و هیچ seed لازم نیست** — کلید تازه با مسیر موجود `ensureSystemSettings`
   (`lib/settings/get-settings.ts:3-19`) در اولین `GET /api/settings` upsert می‌شود.
۸. **production دست نمی‌خورد.** هیچ کارتی `docker-compose.prod.yml`، `.env.production` یا
   `docker/prod/**` را لمس نمی‌کند.

## ۳. دامنهٔ قفل — سنجیده از کد و سایدبار، نه حدس

**قفل می‌شود (۶ سگمنت، ۲۳ صفحه):**

| سگمنت `app/dashboard/` | صفحه‌ها | آیتم منو (`config/menu.ts`) |
|---|---|---|
| `credits/` | ۸ (`page`, `new`, `[id]`, `[id]/edit`, `report`, `bulk-import`, `bulk-import/[id]`, `bulk-import/history`) | «اعتبارات» |
| `purchase-requests/` | ۳ | «خریدهای اعتباری» |
| `introductions/` | ۵ | «معرفی‌نامه‌ها» |
| `introduction-requests/` | ۲ | — (آیتم منو ندارد؛ از دکمهٔ صفحه‌ها می‌آید) |
| `installments/` | ۳ | «اقساط» |
| `settlements/` | ۲ | «تسویه حساب» |

🔸 **سنجیدهٔ مهم:** هیچ‌یک از این ۲۳ صفحه امروز **گیت نقش سمت سرور ندارد**
(`app/dashboard/credits/new/page.tsx` و `installments/page.tsx` بی `requireRole` باز می‌شوند؛
گیت فقط روی APIهاست). پس این `layout.tsx` ها تنها گیت صفحه‌ای این سگمنت‌ها می‌شوند — و همین
است که «محتوا قفل» را واقعی می‌کند، نه تزئینی.

**قفل نمی‌شود (پیش‌فرض مدیر — سؤال باز ۱):** `suppliers` · `contracts` · `promotions` ·
`revenues` · `expenses` · `reports/financial` · `shares` · `my-shares` · `personnel` ·
`overview` · بقیه. دلیل: فروشگاه‌ها و قراردادها برای تخفیف و خدمات غیراعتباری تعاونی هم معنا
دارند، و درآمد/هزینه حسابداری خودِ تعاونی است، نه اعتبار.

**APIهای عضو که بسته می‌شوند** — سنجیده با شمارش گیت نقش در هر route:

| route | امروز | چرا در فهرست است |
|---|---|---|
| `app/api/personnel/me/credit-summary/route.ts` | `requireSession()` و **هیچ** گیت نقش | خلاصهٔ اعتبار خود فرد |
| `app/api/purchase-requests/active/route.ts` | `requireSession()` و **هیچ** گیت نقش | خرید اعتباری باز |
| `app/api/purchase-requests/route.ts` | GET بی گیت؛ POST شاخهٔ عضو (خط ۱۳۷) | ثبت خرید اعتباری |
| `app/api/introduction-requests/route.ts` | GET بی گیت؛ POST شاخهٔ عضو (خط ۵۹-۶۱) | درخواست معرفی‌نامه |
| `app/api/credits/route.ts` | POST شاخهٔ غیر-`isFullAccess` (خط ۷۴) | درخواست اعتبار توسط خود فرد |

بقیهٔ routeهای زیر `credits`/`installments`/`introductions`/`settlements` از قبل گیت
`FULL_ACCESS_ROLES` دارند؛ کارت ۰۴ همان‌ها را هم با همان helper می‌بندد **برای همه جز
`SUPER_ADMIN`** (تصمیم ۲)، چون `ADMIN`/`OPERATOR` هم باید قفل شوند.

## ۴. وضعیت اعتبار فرد برای دکمهٔ سوم — دقیق، از مدل‌های موجود

منبع: `CreditRequest` (اسکیمای کانونیک خط ۵۶۴) و `lib/utils/credit-calc.ts`.
`CreditRequestStatus` = `PENDING | FINANCIAL_REVIEW | APPROVED | REJECTED | CANCELLED`.

```ts
type LandingCreditAction = 'REQUEST' | 'FOLLOW_UP' | 'PURCHASE' | 'INSTALLMENTS'
```

| وضعیت فرد (ترتیب ارزیابی، همین ترتیب) | `action` | دکمه |
|---|---|---|
| ۱. آخرین `CreditRequest` ی `APPROVED` دارد **و** `availableCredit > 0` | `PURCHASE` | «خرید اعتباری» |
| ۲. آخرین `APPROVED` دارد **و** `availableCredit <= 0` | `INSTALLMENTS` | «نمایش اقساط» |
| ۳. `APPROVED` ندارد ولی یک `PENDING`/`FINANCIAL_REVIEW` دارد | `FOLLOW_UP` | «پیگیری درخواست اعتبار» ⚠️ سؤال باز ۲ |
| ۴. وگرنه (هیچ درخواستی، یا فقط `REJECTED`/`CANCELLED`) | `REQUEST` | «درخواست اعتبار» |

- `availableCredit` از **تابع موجود** `getCreditSummary(personnelId).availableCredit`
  (`lib/utils/credit-calc.ts:64`) می‌آید — **بازنویسی فرمول ممنوع**. `getAvailableCredit` را
  مستقیم صدا نزن: بی اعتبار تأییدشده `throw` می‌کند (خط ۲۷)، در حالی که `getCreditSummary`
  همان حالت را با صفر برمی‌گرداند.
- 🔴 **هیچ عددی به کلاینت نرود** — نه `monthlyLimit`، نه `currentDebt`، نه `availableCredit`.
  فقط همان enum چهارحالته. (کمینه‌سازی دادهٔ شخصی، هم‌راستا با `landing-session` §۷.)
- ردیف ۳ (`FOLLOW_UP`) **اختراع مدیر** است، نه نقل سعید: او سه حالت گفت و حالت «درخواست داده،
  جواب نگرفته» را نگفت. نشان‌دادن «درخواست اعتبار» به او یک درخواست تکراری می‌سازد ⇒ سؤال باز ۲.

## ۵. نقطهٔ برخورد با دو بستهٔ موازی — این بسته آخر است

| فایل | مال کی | این بسته |
|---|---|---|
| `apps/etebar/lib/constants/settings.ts` | `registration-v2` کارت ۰۳ | کارت ۰۰ — **بعد از** آن |
| `apps/etebar/app/dashboard/settings/_components/settings-tabs.tsx` | `registration-v2` کارت ۰۳ | کارت ۰۰ — **بعد از** آن |
| `apps/etebar/i18n/messages/{fa,en}.json` | `registration-v2` کارت ۰۶ | کارت ۰۱ — **بعد از** آن |
| `apps/etebar/config/landing.ts` | `landing-session` کارت‌های ۰۴ و ۰۵ | کارت ۰۵ — **بعد از** کارت ۰۵ آن بسته |
| `apps/etebar/app/(landing)/components/session/**` | `landing-session` کارت ۰۴ | کارت ۰۵ — **بعد از** آن |
| `apps/etebar/app/api/session/landing/route.ts` | `landing-session` کارت ۰۱ | کارت ۰۵ — **بعد از** آن |

⇒ **هیچ کارت این بسته واگذار نمی‌شود تا آن کارت متناظر سبز شده باشد.** مدیر پیش از واگذاری هر
کارت، ستون «وضعیت» ی آن بستهٔ دیگر را نگاه می‌کند. فایل مشترک بین دو بسته در دو زمان مختلف
مجاز است؛ هم‌زمان نه.

`apps/etebar/components/providers/session-indicator-sync.tsx` مال `landing-session` کارت ۰۳
است؛ کارت ۰۳ این بسته فایل **دیگری** در همان پوشه می‌سازد
(`credit-module-provider.tsx`) ⇒ هم‌پوشانی ندارد.

## ۶. محیط اجرا و تست

```bash
cd /home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7
atlas-dc up -d db redis minio                      # Postgres: localhost:15432 · کانتینر atlas-postgres-dev
PORT=4100 ETEBAR_KYC_PROVIDER=mock pnpm dev:etebar
```

- **پورت ۴۱۰۰** (dev) و **۴۱۱۰** (`next start` ی کارت ۰۷). ⚠️ **۴۱۰۱ اشغال است** (dev ی bazaar) —
  لمسش نکن. `grep -n '4100\|4110' docker-compose.dev.yml` ⇒ صفر تطابق (سنجیده).
- `ETEBAR_KYC_PROVIDER=mock` در هر تست. زحل واقعی هرگز. **production هرگز.**
- typecheck: `pnpm --filter @atlas/etebar typecheck` · تست واحد: `pnpm --filter @atlas/etebar test`
  (vitest، `apps/etebar/vitest.config.ts`).
- SQL: `docker exec atlas-postgres-dev psql -U atlas -d etebar_db -Atc "<query>"`
  (الگوی `apps/etebar/scripts/e2e-phase-a/lib.mjs:6-10`).
- ورود برنامه‌ای: کلاس `Client` ی `apps/etebar/scripts/e2e-phase-a/lib.mjs:24-67` —
  `signIn('password', { identifier, password })`. مدیر: `saeed@aatilis.ir` / `123456`
  (نقشش را با SQL بسنج — کارت‌ها به `SUPER_ADMIN` بودنش تکیه نکنند بی سنجش).
- **روشن/خاموش کردن کلید در تست** (و برگرداندنش در پایان):
  ```bash
  docker exec atlas-postgres-dev psql -U atlas -d etebar_db -Atc \
    "update \"SystemSetting\" set value='true' where key='creditModule.enabled'"
  ```

## ۷. قرارداد مشترک — رشته‌های دقیق، حدس نزنید

**کلید تنظیمات** (کارت ۰۰ می‌سازد؛ ۰۲/۰۳/۰۴/۰۵ همین رشته را می‌خوانند):

| key | پیش‌فرض | group | type | label |
|---|---|---|---|---|
| `creditModule.enabled` | `false` | `creditModule` | `boolean` | `سامانه اعتبار فعال` |

`SETTINGS_GROUPS.creditModule = 'سامانه اعتبار'`.

**API ی داخلی** (کارت ۰۰ می‌سازد، `lib/credit-module/`):

```ts
// index.ts (server)
export async function isCreditModuleEnabled(): Promise<boolean>
export async function isCreditLocked(user: { role: string }): Promise<boolean>
export function creditModuleDisabledResponse(): NextResponse   // 403، کد CREDIT_MODULE_DISABLED
// rules.ts (خالص، قابل تست واحد — بی db)
export function isCreditLockedFor(role: string, enabled: boolean): boolean
export function landingCreditAction(input: {
  latestApprovedExists: boolean
  availableCredit: number
  hasOpenRequest: boolean
}): LandingCreditAction
```

**کد خطای API** (کارت ۰۴ می‌دهد، کارت ۰۷ همین رشته را می‌سنجد):

| کد | HTTP | پیام فارسی |
|---|---|---|
| `CREDIT_MODULE_DISABLED` | `403` | `سامانه اعتبار فعلاً فعال نیست.` |

**متن «به‌زودی» صفحه‌ها** (کارت ۰۲، یکسان برای هر شش سگمنت — از یک ثابت مشترک در
`lib/credit-module/`، نه شش‌بار تایپ‌شده):

| پراپ `<ComingSoon>` | مقدار |
|---|---|
| `title` | «سامانه اعتبار» |
| `description` | «خرید اعتباری، معرفی‌نامه و اقساط برای این تعاونی هنوز فعال نشده است. با فعال‌شدن، همین صفحه‌ها در دسترس خواهند بود.» |
| `icon` | `wallet` |
| `variant` | `page` |
| `bullets` | `['درخواست و تخصیص اعتبار', 'خرید اعتباری از فروشگاه‌های طرف قرارداد', 'صدور معرفی‌نامه', 'اقساط و کسر از حقوق']` |

🔴 **`expectedSprint` ندهید** — شماره‌ی فاز این قابلیت معلوم نیست و «در فاز X» ی اشتباه بدتر از
«به‌زودی» است (`docs/core/COMING_SOON.md` بند «پراپ expectedSprint»).

**رشته‌های دکمهٔ سوم هیرو** (کارت ۰۵، در `config/landing.ts` زیر `session.credit`):

| کلید | متن | مقصد |
|---|---|---|
| `disabled` | `'سامانه اعتبار — به‌زودی'` | — (غیرقابل‌کلیک، `soon`) |
| `request` | `'درخواست اعتبار'` | `/dashboard/credits` |
| `followUp` | `'پیگیری درخواست اعتبار'` | `/dashboard/credits` |
| `purchase` | `'خرید اعتباری'` | `/dashboard/introduction-requests/new` |
| `installments` | `'نمایش اقساط'` | `/dashboard/installments` |

⚠️ **سنجیده و مهم:** هر چهار مقصد بالا امروز صفحه‌ی **مدیریتی**‌اند؛ در `config/menu.ts` هر چهار
آیتم برای `PERSONNEL` با `disabled: true` آمده‌اند، یعنی **هیچ صفحهٔ اعتبارِ عضو‌محور امروز وجود
ندارد**. چون پیش‌فرض کلید **خاموش** است، این چهار رشته امروز اصلاً رندر نمی‌شوند و کسی به مسیر
مرده نمی‌خورد. ⇒ سؤال باز ۳.

---

## ۸. جدول مالکیت و وضعیت

موج = ترتیب اجرا. **کارت‌های یک موج هم‌زمان واگذار می‌شوند و مسیرهایشان هم‌پوشانی ندارد.**
فایل مشترک بین دو موج مختلف مجاز است (پشت‌سرهم)، بین دو کارت یک موج نه.

| # | موج | مسیرهای مالکیتی | agent | اندازه | وضعیت | کامیت |
|---|---|---|---|---|---|---|
| [۰۰](./00-setting-and-guard.md) | ۱ | `apps/etebar/lib/credit-module/**` · `apps/etebar/lib/constants/settings.ts` · `apps/etebar/app/dashboard/settings/_components/{credit-module-form.tsx,settings-tabs.tsx}` | impl-build | متوسط | ✅ | `4c02f502` |
| [۰۱](./01-i18n-coming-soon.md) | ۱ | `apps/etebar/i18n/messages/{fa,en}.json` | impl-chore | کوچک | ✅ | `2f934a35` |
| [۰۲](./02-page-lock.md) | ۲ | `apps/etebar/app/dashboard/{credits,purchase-requests,introductions,introduction-requests,installments,settlements}/layout.tsx` (۶ فایل تازه) | impl-feature | متوسط | ✅ | `92e2abc8` |
| [۰۳](./03-sidebar-coming-soon.md) | ۲ | `apps/etebar/config/menu.ts` · `apps/etebar/components/providers/credit-module-provider.tsx` · `apps/etebar/app/dashboard/layout.tsx` · `apps/etebar/components/layouts/dashboard-layout.tsx` · `apps/etebar/components/layouts/sidebar/sidebar-menu.tsx` | impl-feature | متوسط | ✅ | `8e2e8a46` |
| [۰۴](./04-api-close.md) | ۲ | `apps/etebar/app/api/{credits,installments,introductions,introduction-requests,purchase-requests,settlements}/**` · `apps/etebar/app/api/personnel/me/credit-summary/route.ts` | impl-build | متوسط-بزرگ | ✅ | `d8f2e84e` |
| [۰۵](./05-landing-credit-cta.md) | ۳ | `apps/etebar/app/api/session/landing/route.ts` · `apps/etebar/app/(landing)/components/session/hero-session.tsx` · `apps/etebar/app/(landing)/components/hero.tsx` · `apps/etebar/config/landing.ts` | impl-build | متوسط | ✅ | `56ebca30` |
| [۰۶](./06-docs.md) | ۴ | `docs/etebar/features/CREDIT_MODULE.md` · `docs/etebar/tasks/IMPLEMENTATION_MAP.md` · `docs/etebar/ROADMAP.md` | impl-feature | کوچک-متوسط | ✅ | `1bababd2` |
| [۰۷](./07-verify.md) | ۵ | `docs/etebar/tasks/credit-module-toggle/07-VERIFY-RESULT.md` · `apps/etebar/scripts/credit-module/**` | impl-verify | متوسط-بزرگ | ⏭ تست مرورگر سعید روی production | — |

### توصیهٔ agent — یک خط دلیل برای هرکدام

| # | agent | چرا |
|---|---|---|
| ۰۰ | `impl-build` | قرارداد مرکزی کل بسته: یک تابع خالص که پنج کارت دیگر به آن تکیه می‌کنند + مرز نقش `SUPER_ADMIN`. اشتباهش پنج کارت را با خودش می‌برد |
| ۰۱ | `impl-chore` | پنج کلید JSON با نام و متن مشخص، صفر قضاوت. ⚠️ `omitClaudeMd` ⇒ کارت قواعد لازمش را خودش حمل می‌کند |
| ۰۲ | `impl-feature` | شش فایل هم‌شکل با یک الگوی تکرارشده و یک API ی مستند (`<ComingSoon>` ی `@atlas/ui`) — الگو از قبل در وکیل‌یار زنده است، فقط باید وفادار دنبال شود |
| ۰۳ | `impl-feature` | زنجیرهٔ موجود layout → provider → hook → منو را دنبال می‌کند و `buildItemDisabled` ی موجود را دوباره استفاده می‌کند؛ قضاوت معماری تازه ندارد |
| ۰۴ | `impl-build` | ~۲۸ route، هر کدام شکل گیت متفاوتی دارد (بعضی گیت نقش دارند، دو تا هیچ ندارند، سه تا شاخهٔ عضو/مدیر دارند). «یک خط به بالای هر فایل اضافه کن» **نیست** — هر فایل یک قضاوت دارد که گیت کجا بنشیند تا شاخهٔ `SUPER_ADMIN` نشکند |
| ۰۵ | `impl-build` | قرارداد endpoint مشترک با بستهٔ لندینگ را گسترش می‌دهد (payload، کمینه‌سازی داده، hydration) و ماشین حالت چهارحالته را روی توابع موجود می‌نشاند بی بازنویسی فرمول اعتبار |
| ۰۶ | `impl-feature` | سند تازه‌ای که تصمیم‌ها و دامنهٔ قفل را ثبت می‌کند — نوشتنش قضاوت دارد، ولی الگویش از `docs/etebar/features/SHAREHOLDER_REGISTER.md` می‌آید |
| ۰۷ | `impl-verify` | شرط‌های سعید باید **مشاهدهٔ یک نفر دیگر** باشد؛ و تنها کارتی است که مرورگر می‌زند (درایور را هم خودش می‌نویسد) |

> 📌 **درس فاز ۱۶ (`PROMPTS.md` §۲) سنجیده شد:** کارت ۰۴ «همین یک خط را ۲۸ بار کپی کن» **به
> نظر می‌رسد** و نیست — سنجش شمارش گیت نقش در هر route (§۳) نشان داد سه شکل مختلف وجود دارد.
> پس `impl-build`، نه `impl-chore`. کارت ۰۲ (۶ فایل هم‌شکل، API ی مستند، صفر شکل متفاوت)
> واقعاً مکانیکی است و `impl-feature` برایش بس است. هیچ کارتی `impl-metronic` نیست: هیچ صفحهٔ
> Metronic ی کپی نمی‌شود — `<ComingSoon>` یک کامپوننت آمادهٔ هسته است.

### وابستگی‌ها

```
۰۰ ──┬─> ۰۲ ──┐
     ├─> ۰۳ ──┼─> ۰۵ ─> ۰۶ ─> ۰۷
     └─> ۰۴ ──┘
۰۱ ───> ۰۲        (بی ۰۱ متن «به‌زودی» انگلیسی دیده می‌شود — پایین را بخوان)
```

- **۰۱ قبل از ۰۲ لازم است، و این تله‌ی اصلی این بسته است:** `apps/etebar/i18n/messages/fa.json`
  امروز namespace ی `atlasUi.comingSoon` را **ندارد** (سنجیده: `atlasUi` در خط ۱۰۲ هست ولی
  `comingSoon` زیرش نیست — در `en.json` هم نیست). `<ComingSoon>` رشته‌هایش را با
  `i18next.t('atlasUi.comingSoon.*', { defaultValue: 'Coming soon' })` می‌خواند
  (`packages/core/ui/components/common/coming-soon.tsx:25-26`) ⇒ بی کارت ۰۱، کاربر فارسی‌زبان
  نشانِ **انگلیسی** «Coming soon» می‌بیند. این کرش نمی‌دهد، پس تست typecheck هم نمی‌گیردش.
- ۰۲/۰۳/۰۴ به `lib/credit-module/` (کارت ۰۰) نیاز دارند و هم‌موج‌اند (مسیرهایشان جداست).
- ۰۵ به کارت ۰۰ **و** به سبز شدن `landing-session` کارت‌های ۰۱/۰۴/۰۵ نیاز دارد (§۵).
- ۰۶ تا ۰۵ سبز نشده نوشته نمی‌شود؛ ۰۷ آخرین کارت است.
- **پنجرهٔ بین ۰۲ و ۰۳ طبیعی است:** بعد از ۰۲، آیتم منو هنوز بی نشان است ولی صفحه قفل شده.
  یک موج طول می‌کشد و باگ نیست.

## ۹. شرط‌های پذیرش کل بسته

۱. با کلید **خاموش** (پیش‌فرض) و نشست یک `ADMIN`: هر شش سگمنت اعتبار «به‌زودی» **فارسی** نشان
   می‌دهند، صفحه ۲۰۰ است (نه ۴۰۴، نه redirect)، و آیتم‌های منوی اعتبار نشان «به زودی» دارند.
۲. با همان کلید خاموش و نشست `SUPER_ADMIN`: همان شش سگمنت **محتوای واقعی** دارند و APIهایشان
   ۲۰۰ می‌دهند.
۳. با کلید خاموش، پنج API ی §۳ برای نقش غیر-`SUPER_ADMIN` ⇒ `403` با کد `CREDIT_MODULE_DISABLED`.
۴. کلید **روشن** ⇒ همه‌چیز عیناً مثل امروز (هیچ رگرسیونی): صفحه‌ها محتوا دارند، APIها ۲۰۰.
۵. لندینگ: واردشده با کلید خاموش ⇒ دکمهٔ سوم «سامانه اعتبار — به‌زودی» غیرقابل‌کلیک.
۶. `pnpm --filter @atlas/etebar typecheck` صفر خطا و `pnpm --filter @atlas/etebar test` سبز
   (شامل `lib/credit-module/rules.spec.ts` ی کارت ۰۰).

## ۱۰. سؤال‌های باز برای سعید (مدیر بپرسد — هیچ کارتی اختراع نکند)

**۱) دامنهٔ قفل — «فروشگاه‌ها»، «قراردادها»، «تبلیغات» هم قفل شوند؟** پیش‌فرض مدیر: **نه**
(§۳). استدلال: فروشگاه و قرارداد طرف‌قرارداد برای تخفیف و خدمات غیراعتباری تعاونی هم به کار
می‌آیند، و «درآمدها/هزینه‌ها/گزارش مالی» حسابداری خودِ تعاونی است نه اعتبار. اگر منظورتان از
«فقط بخش‌های غیر اعتبار فعال باشد» شامل این‌ها هم بود، یک ردیف به فهرست §۳ اضافه می‌شود (کار
کمی است: یک `layout.tsx` دیگر).

**۲) کسی که درخواست اعتبار داده و جواب نگرفته، دکمه‌اش چه باشد؟** شما سه حالت گفتید (درخواست
نداده / اعتبار خرید دارد / سقف پر). حالت چهارم «درخواست داده، در انتظار بررسی مالی» را
نگفتید. پیش‌فرض پیاده‌شده: «پیگیری درخواست اعتبار» (همان مقصد). گزینه‌ها: (الف) همین ·
(ب) همان «درخواست اعتبار» · (ج) دکمه‌ای نشان نده.

**۳) صفحه‌های اعتبارِ عضو‌محور کِی ساخته شوند؟** امروز **هیچ** صفحه‌ی اعتباری برای عضو وجود
ندارد — هر چهار آیتم («اعتبارات»، «خریدهای اعتباری»، «معرفی‌نامه‌ها»، «اقساط») در
`config/menu.ts` برای `PERSONNEL` با `disabled: true` آمده‌اند و صفحه‌هایشان مدیریتی‌اند. پس
سه دکمه‌ی «درخواست اعتبار / خرید اعتباری / نمایش اقساط» تا ساخته‌شدن آن صفحه‌ها مقصد واقعی
ندارند. چون پیش‌فرض سامانه خاموش است، امروز مشکلی پیش نمی‌آید — ولی **پیش از روشن‌کردن کلید،
یک فاز جدا برای این سه صفحه لازم است.** تأیید می‌کنید که فاز بعدی باشد؟

**۴) متن «به‌زودی» ی صفحه‌ها** (§۷) را مدیر نوشته. تأیید می‌کنید یا متن خودتان را می‌دهید؟

## پاسخ سعید (۱۴۰۵/۰۸/۰۹، ETB-M7 — قطعی)
- **دامنه‌ی قفل §۱۰ بند ۱:** «فروشگاه‌ها/تأمین‌کنندگان»، «قراردادها» و «تبلیغات» **هم** قفل شوند (برخلاف پیش‌فرض مدیر). کارت‌های ۰۲/۰۳/۰۴ این بخش‌ها را به فهرست اضافه کنند.
- دکمه‌ی «گزارش تعاونی» لندینگ ⇒ `/dashboard`؛ دکمه‌ی سوم هیرو (اعتبار) همان کارت ۰۵ است.
- **§۱۰ بند ۲:** درخواست اعتبار بی‌جواب ⇒ «پیگیری درخواست اعتبار» (پیش‌فرض پیاده‌شده، تأیید شد).
- **§۱۰ بند ۳:** صفحه‌های اعتباری عضو ⇒ **فاز بعدی، جدا** (پس از «سهام من»، پیش از روشن کردن کلید).
- **§۱۰ بند ۴ — متن «به‌زودی» (تأییدشده، عیناً همین؛ اگر §۷ متن دیگری دارد این مقدم است):**
  «این بخش به‌زودی در دسترس قرار می‌گیرد. سامانه اعتبار تعاونی در حال آماده‌سازی است.»
