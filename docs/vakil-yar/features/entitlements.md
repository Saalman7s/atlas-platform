# S1-G — موتور طرح و دسترسی پویا (`@atlas/entitlements`)

> spec برای یک نشست پیاده‌سازی. منبع وضعیت: [`../tasks/mvp/TASKS.md`](../tasks/mvp/TASKS.md) بخش `S1-G`.
> **پیش‌نیاز هیچ‌چیز نیست؛ ولی پیش‌نیاز `S1-H`/`S1-I`/`S1-K`/`S1-L`/`S1-N`/`S1-O` است.** ترتیب را نشکن.

## ۱. چرا

امروز ماتریس دسترسی یک آبجکت سخت‌کد `Record<RoleKey, Record<Tier, Set<Capability>>>` در
`apps/vakil-yar/lib/auth/capabilities.ts` است (۷۵ خط، خطوط ۴۰–۷۳). سه مشکل:

۱. `Tier` یک enum پریزما است، پس افزودن طرح = migration.
۲. جابه‌جایی یک قابلیت بین طرح‌ها = ویرایش کد منطقی.
۳. بند ۳ پیوست ۱ قرارداد تعهد داده: «جابه‌جایی یک امکان میان طرح‌ها، صرفاً یک تغییر پیکربندی
   باشد و نیازمند بازنویسی نرم‌افزار نباشد.» وضع فعلی این تعهد را برآورده نمی‌کند.

## ۲. مدل طرح — تثبیت‌شده، از خودت درنیاور

> 🔄 **تصمیم سعید ۱۴۰۵/۰۷/۲۲: «وکیل حرفه‌ای» (طرح `golden`، طرح طلایی) از محصول حذف می‌شود و کیف پول جایش را می‌گیرد.**
> هزینه‌ی هر خدمتِ فراتر از طرح پایه، هنگام استفاده از کیف پول کاربر کسر می‌شود. سه طرح پایه اشتراک ماهانه‌اند.
>
> وضع کد هنوز چهار طرح است: `golden` در `lib/auth/plans.ts`، seed و حساب‌های تست هست. لندینگ آن را نشان نمی‌دهد (`940ae872`).
> برداشتن `golden` و ساخت کیف پول کار محصول است و هنوز spec ندارد. باز است که قابلیت‌های `golden` هرکدام به کدام سمت بروند:
> طرح پایه، یا خدمت پولی از کیف پول. این تصمیم بند ۳ پیوست ۱ قرارداد («چهار طرح فروشی») را هم عوض می‌کند.

بند ۳ پیوست ۱ (سند امضایی ۱۴۰۵۰۵۱۱۴): **دقیقاً چهار طرح فروشی**.

| `planKey` | نام فارسی | چه کسی می‌خرد |
|---|---|---|
| `trainee-basic` | طرح پایه — وکیل کارآموز | نقش `TRAINEE` |
| `independent-basic` | طرح پایه — وکیل مستقل | نقش `INDEPENDENT` |
| `supervisor-basic` | طرح پایه — وکیل سرپرست | نقش `SUPERVISOR` |
| `golden` | **طرح طلایی** | هر سه نقش — ارتقای اختیاری |

- محتوای `golden` به ازای هر نقش **فرق می‌کند** (بند ۲ پیوست)، قیمتش برای هر سه یکی است.
- ⚠️ نام طرح **«طلایی»** است، نه «حرفه‌ای». هیچ‌جا `PROFESSIONAL`/`PRO`/«حرفه‌ای» ننویس —
  نه در کد، نه در UI، نه در i18n، نه در seed.
- نقش `STAFF` طرح نمی‌خرد؛ دسترسی‌اش فقط از `PermissionGrant` می‌آید (رفتار فعلی حفظ شود).

## ۳. دو حالت موتور

| `mode` | معنا | کِی |
|---|---|---|
| `matrix` | قابلیت = f(نقش، طرح) | **پیش‌فرض امروز** — مطابق بند ۲ پیوست |
| `levels` | طرح‌ها یک زنجیره‌ی تجمعی خطی‌اند؛ هر سطح شامل سطح قبلی. نقش در تصمیم دخالت ندارد | اگر کارفرما به مدل چهار پنل `architecture/پنل کارآموز.pdf` برگردد |

در `levels`، ترتیب زنجیره این است:
`trainee-basic` < `independent-basic` < `supervisor-basic` < `golden`.

**به همین دلیل چهار `planKey` هم‌سطح است، نه دو تا.** اگر `golden` را یک فلگ بولی روی طرح پایه
مدل کنی، حالت `levels` اصلاً قابل بیان نیست. این تصمیم را عوض نکن.

## ۴. پکیج جدید `packages/core/entitlements`

الگوی ساختار را از `packages/core/scheduler` بگیر (کوچک‌ترین و تازه‌ترین پکیج هسته). دقیقاً
سه چیز دارد: `package.json` · `src/` · `README.md`. **`tsconfig.json` ندارد و تو هم نساز** —
پکیج source-only است (`"main": "./src/index.ts"`) و اپ مصرف‌کننده خودش transpile می‌کند.
`packages/core/s3` الگوی اشتباهی است برای این کار؛ آن build می‌شود و `dist/` دارد.

به `package.json` این پکیج یک اسکریپت `"check"` اضافه کن (scheduler اصلاً `scripts` ندارد) تا
دستور تست بند ۱۰ کار کند.

⚠️ **قاعده‌ی AGENTS.md:** پکیج‌های زیر `packages/` حق ندارند `@/*` را import کنند و نباید به
پریزما یا `next` وابسته شوند. این پکیج باید **خالص و بدون I/O** باشد — فقط تابع و تایپ.
`RoleKey` را به‌صورت جنریک/رشته بگیر، نه `import { RoleKey } from '@prisma/vakil-yar-client'`.

### API عمومی

```ts
export type PlanModelMode = 'matrix' | 'levels'

export type PlanModel<Cap extends string = string> = {
  mode: PlanModelMode
  roles: readonly string[]
  /** در حالت levels، ترتیب همین آرایه = ترتیب زنجیره */
  plans: readonly { key: string; label: string }[]
  capabilities: readonly { key: Cap; label: string }[]
  /**
   * matrix → کلید `${roleKey}:${planKey}`
   * levels → کلید `${planKey}`
   */
  grants: Readonly<Record<string, readonly Cap[]>>
  /** نقش‌هایی که هیچ قابلیتی از طرح نمی‌گیرند و فقط از grant سفارشی تغذیه می‌شوند */
  grantOnlyRoles?: readonly string[]
}

export function definePlanModel<Cap extends string>(m: PlanModel<Cap>): PlanModel<Cap>

export function resolveCapabilities<Cap extends string>(
  model: PlanModel<Cap>,
  input: { roleKey: string; planKey: string; customGrants?: readonly string[] },
): Set<Cap>

export function hasCapability<Cap extends string>(
  model: PlanModel<Cap>, input: { roleKey: string; planKey: string; customGrants?: readonly string[] }, cap: Cap,
): boolean

/** طرح پایه‌ی یک نقش — برای migration و ثبت‌نام */
export function basePlanForRole<Cap extends string>(model: PlanModel<Cap>, roleKey: string): string | undefined
```

قواعد رفتاری:

- `matrix`: فقط `grants['ROLE:PLAN']` خوانده می‌شود. کلید ناموجود = مجموعه‌ی خالی (نه خطا).
- `levels`: همه‌ی طرح‌های `plans` از ابتدا تا و شامل `planKey` تجمیع می‌شوند.
- `customGrants` (همان `PermissionGrant` دیتابیس) **همیشه** در هر دو حالت اضافه می‌شود.
- نقشی که در `grantOnlyRoles` باشد (یعنی `STAFF`) از طرح هیچ‌چیز نمی‌گیرد، فقط `customGrants`.
- `planKey` ناشناخته = مجموعه‌ی خالی + یک `console.warn`. هرگز throw نکن — نباید یک رکورد
  خراب دیتابیس کل داشبورد را ۵۰۰ کند.

### تست

`packages/core/entitlements` اولین پکیج هسته با تست واحد است. Jest در مونوریپو فقط برای
`services/ai-print-api` سیم‌کشی شده. **برای این پکیج تست‌رانر جدید راه نینداز** — یک فایل
`src/__checks__/plan-model.check.ts` بنویس که با `node --test` یا حتی یک `assert` ساده و
اسکریپت `pnpm --filter @atlas/entitlements check` اجرا شود. چهار سناریو کافی است:
matrix درست، levels تجمعی، `customGrants` اضافه‌شونده، `STAFF` فقط grant.

## ۵. تغییر اسکیما

**فایل کانونی:** `packages/core/database/prisma/vakil-yar/schema.prisma`
**کپی دوم که باید هم‌زمان به‌روز شود:** `apps/vakil-yar/prisma/schema.prisma` (قاعده‌ی AGENTS.md)

۱. `Subscription.tier Tier` → `planKey String` (خط ۲۲۵ فایل کانونی).
۲. `enum Tier { BASIC PRO }` (خطوط ۲۱–۲۴) **حذف شود**.

### migration دستی — این را خودکار نگذار

نگاشت `BASIC` به طرح پایه نیازمند دانستن **نقش** است، و `Subscription` به `User` وصل است نه
`Membership`. SQL باید join بزند:

```sql
ALTER TABLE "Subscription" ADD COLUMN "planKey" TEXT;

UPDATE "Subscription" s SET "planKey" = 'golden' WHERE s."tier" = 'PRO';

UPDATE "Subscription" s SET "planKey" = CASE m."roleKey"
    WHEN 'TRAINEE'     THEN 'trainee-basic'
    WHEN 'INDEPENDENT' THEN 'independent-basic'
    WHEN 'SUPERVISOR'  THEN 'supervisor-basic'
    ELSE 'trainee-basic'
  END
FROM "Membership" m
WHERE m."userId" = s."userId" AND s."tier" = 'BASIC';

-- کاربر بدون عضویت (نباید وجود داشته باشد، ولی ستون NOT NULL می‌شود)
UPDATE "Subscription" SET "planKey" = 'trainee-basic' WHERE "planKey" IS NULL;

ALTER TABLE "Subscription" ALTER COLUMN "planKey" SET NOT NULL;
ALTER TABLE "Subscription" DROP COLUMN "tier";
DROP TYPE "Tier";
```

دستورها طبق `docs/core/DATABASE_MIGRATIONS.md` — **هرگز `prisma` خام per-app نزن**، از
اسکریپت‌های `packages/core/database` برو. نام migration: `entitlements_plan_key`.

## ۶. تله‌های عملیاتی — اینها را با خواندن کد نمی‌فهمی

- **Prisma ۷:** `datasource` بدون `url`. همه‌ی دستورها `--config prisma.config.vakil-yar.ts`
  می‌خواهند، **نه `--schema`**.
- **بعد از تغییر اسکیما، `prisma generate` باید روی هاست هم اجرا شود، نه فقط داخل کانتینر.**
  وگرنه فرانت کلاینت قدیمی را می‌بیند و خطای تایپ کاملاً گمراه‌کننده می‌دهد (مثلاً می‌گوید
  `planKey` وجود ندارد در حالی که در اسکیما هست).
- **هر endpoint `tenantId` را از سشن می‌گیرد، هرگز از ورودی کاربر** — `requireTenant()`.
- **افزودن یک پکیج هسته به این اپ سه فایل می‌خواهد، نه یکی** — و فراموش‌کردن هر کدام یک خطای
  متفاوت و گمراه‌کننده می‌دهد:
  ۱. `apps/vakil-yar/package.json` → `"@atlas/entitlements": "workspace:*"`. بدون این،
     `turbo prune --docker` پکیج را ساکت می‌اندازد بیرون و فقط بیلد داکر می‌شکند، نه dev (AGENTS.md).
  ۲. `apps/vakil-yar/tsconfig.json` → `paths`. بدون این، typecheck ماژول را پیدا نمی‌کند.
  ۳. `apps/vakil-yar/next.config.ts` → `transpilePackages`. بدون این، dev کار می‌کند ولی
     `next build` روی سینتکس TS پکیج می‌شکند.
  بعد از ویرایش `package.json` یک بار `pnpm install` در ریشه لازم است.

## ۷. فایل‌هایی که لمس می‌شوند

| فایل | کار |
|---|---|
| `packages/core/entitlements/**` | جدید — پکیج خالص |
| `packages/core/database/prisma/vakil-yar/schema.prisma` | `planKey`، حذف `Tier` |
| `apps/vakil-yar/prisma/schema.prisma` | همان تغییر، هم‌زمان |
| `packages/core/database/prisma/vakil-yar/migrations/**` | migration دستی بالا |
| `packages/core/database/prisma/vakil-yar/seed.ts` | خطوط ۴۸–۵۴: شش ترکیب → `planKey`؛ نام‌های «حرفه‌ای» → «طلایی»؛ خط ۷۸ و ۱۴۶ هم |
| `apps/vakil-yar/package.json` | افزودن `"@atlas/entitlements": "workspace:*"` |
| `apps/vakil-yar/next.config.ts` | خط ۲۱–۲۴ — افزودن `'@atlas/entitlements'` به `transpilePackages`. **بدونش پکیج source-only اصلاً بیلد نمی‌شود** |
| `apps/vakil-yar/tsconfig.json` | خط ۵۳–۵۵ — افزودن مسیر `"@atlas/entitlements": ["../../packages/core/entitlements/src/index.ts"]` |
| `apps/vakil-yar/lib/auth/plans.ts` | **جدید** — فقط داده: `definePlanModel({...})` با چهار طرح و همان قابلیت‌های فعلی |
| `apps/vakil-yar/lib/auth/capabilities.ts` | ماتریس سخت‌کد حذف؛ فقط تایپ `Capability` و re-export بماند |
| `apps/vakil-yar/lib/current-user.ts` | `tier` → `planKey`؛ `can()` روی `resolveCapabilities`؛ `STAFF` همان مسیر `PermissionGrant` |
| `apps/vakil-yar/lib/auth.ts` | خطوط ۲۵، ۵۸، ۱۲۳، ۱۳۷ — `tier` → `planKey` در سشن/JWT |
| `apps/vakil-yar/types/next-auth.d.ts` | همان تغییر |
| `apps/vakil-yar/config/menu.ts` | فیلد `permissions?: string[]` از قبل **هست و بلااستفاده است** — همین را به‌عنوان گیت قابلیت زنده کن |
| `apps/vakil-yar/lib/modules/types.ts` | افزودن `permissions?: string[]` به `ModuleMenuItem` (قرینه‌ی `MenuItem` هسته) |
| `apps/vakil-yar/components/layouts/sidebar/sidebar-menu.tsx` | خط ۸۵–۹۰ — `canSeeItem` باید علاوه بر `roles`، `permissions` را هم گیت کند. TODO خط ۸۸ همین است |
| `apps/vakil-yar/hooks/use-current-user.ts` | باید مجموعه‌ی قابلیت‌های کاربر را هم بدهد (پایین) |

### مرز کلاینت/سرور — مهم‌ترین تله‌ی این تسک

`sidebar-menu.tsx` یک کامپوننت `'use client'` است و `useCurrentUser()` می‌خواند، ولی `can()`
برای `STAFF` به دیتابیس می‌زند و async است. **در کلاینت `can()` را صدا نزن.**

راه درست: مجموعه‌ی قابلیت‌های کاربر یک بار در سرور حساب شود و از همان مسیری که امروز
`roleKey` به کلاینت می‌رسد (سشن NextAuth) به کلاینت برسد — یعنی `capabilities: string[]` را
در `lib/auth.ts` هنگام ساخت سشن پر کن، کنار `planKey`. آن‌وقت `canSeeItem` یک چک همگام روی
آرایه است.

⚠️ اندازه‌ی کوکی: فهرست قابلیت‌ها الان ~۳۰ رشته است و جا می‌شود. اگر از ~۱۰۰ گذشت این
راه‌حل می‌شکند — آن موقع باید به یک endpoint جدا منتقل شود، ولی **در این تسک نه**.

## ۸. آنچه در این تسک نیست

- صفحه‌ی تعرفه، قیمت، یا اتصال درگاه — اسپرینت ۲.
- UI خرید/ارتقای طرح.
- `S1-O` (صفحه‌ی مدیریت دسترسی منشی) — فقط باید فهرست قابلیت‌های قابل‌واگذاری را از همین
  موتور بخواند؛ خود صفحه تسک جداست.
- تغییر هیچ صفحه‌ی «به‌زودی» (`S1-T`) — دست نزن.

## ۹. معیار پذیرش — عددی و قابل‌آزمون

۱. جابه‌جایی قابلیت `case.report.chart` از `INDEPENDENT:golden` به `INDEPENDENT:independent-basic`
   فقط با ویرایش `lib/auth/plans.ts` انجام شود — `git diff` بعد از این جابه‌جایی باید **دقیقاً
   یک فایل** نشان دهد.
۲. تعویض `mode` از `matrix` به `levels` در `lib/auth/plans.ts` بدون هیچ تغییر کد دیگری،
   اپ را بالا نگه دارد و هر چهار پنل را گیت کند.
۳. `grep -rn "Tier\|tier ===\|'PRO'\|PROFESSIONAL\|حرفه‌ای" apps/vakil-yar --include=*.ts --include=*.tsx`
   هیچ نتیجه‌ای در منطق دسترسی ندهد.
۴. ورود با هر شش کاربر seed و تأیید اینکه منوی سایدبار هر کدام دقیقاً همان چیزی است که
   `plans.ts` می‌گوید — **در مرورگر، نه فقط typecheck**.
۵. یک کارآموز با `planKey='golden'` قابلیت‌های اضافه را در منو ببیند؛ همان کارآموز با
   `trainee-basic` نبیند.
۶. کاربر `STAFF` بدون هیچ `PermissionGrant` هیچ آیتم گیت‌شده‌ای نبیند؛ با افزودن یک grant،
   دقیقاً همان یک آیتم ظاهر شود.
۷. `cd apps/vakil-yar && npx tsc --noEmit` پاک، و `pnpm build` کل مونوریپو سبز.

## ۱۰. دستور تست

```bash
# ۱) پکیج
pnpm --filter @atlas/entitlements check

# ۲) اسکیما (طبق docs/core/DATABASE_MIGRATIONS.md)
pnpm --filter @atlas/database db:migrate:vakil-yar entitlements_plan_key
pnpm --filter @atlas/database db:generate:vakil-yar     # روی هاست هم اجرا کن
pnpm --filter @atlas/vakil-yar db:seed

# ۳) تایپ و بیلد
cd apps/vakil-yar && npx tsc --noEmit
pnpm build

# ۴) زنده
docker compose -f docker-compose.dev.yml up -d vakil-yar
# ورود با 09120000001..06 ، رمز 123456
```
