# نقشهٔ به‌روزنگه‌داشتن وابستگی‌ها

> **بررسی‌شده ۱۴۰۵/۰۷/۰۶ (2026-09-28).** هر «آخرین نسخه» از رجیستری گرفته شده، نه
> از حافظه: `npm view <pkg> dist-tags --json`. هدف، بمپ یک‌باره نیست؛ **عقب‌نماندن
> مستمر** است — بخش ۵ همان است.

## ۰. سه چیزی که اگر بقیه را نخواندید، اینها را بخوانید

**یک — «پریزما ۸ منتشر شده» درست نیست، و سیاست `"*"` دقیقاً روی همین مین نشسته.**
`prisma@latest` روی رجیستری `8.0.0-rc.17` است (۲۰۲۶-۰۹-۲۴) — پریزما یک RC را روی تگ
`latest` منتشر کرده. ولی `@prisma/client@latest` و `@prisma/adapter-pg@latest` هنوز
**۷٫۱۰٫۰**اند و نسخهٔ `8.0.0` آنها **اصلاً روی npm وجود ندارد**. `npm view 'prisma@*'
version` همین حالا `8.0.0-rc.17` برمی‌گرداند. یعنی یک `pnpm update --latest` روی این
چهار بستهٔ `"*"`، امروز CLI نسخهٔ ۸ RC را کنار client نسخهٔ ۷ می‌نشاند.

**دو — `node-linker=isolated` غیرفعال است و کسی ندیده.** از pnpm ۱۱ به بعد از
`.npmrc` فقط auth و registry خوانده می‌شود؛ بقیه باید در `pnpm-workspace.yaml` با
کلید camelCase باشند. روی همین مخزن:

```
$ for k in node-linker network-concurrency fetch-retries ignore-scripts registry; do
    printf '%-22s -> %s\n' "$k" "$(pnpm config get $k)"; done
node-linker            -> undefined
network-concurrency    -> undefined
fetch-retries          -> undefined
ignore-scripts         -> undefined
registry               -> http://localhost:8081/repository/npm/
```

از نُه خط `.npmrc` ریشه فقط `registry` اثر دارد؛ `docker/.npmrc` هم همین. یعنی
`network-concurrency=4` که یادداشت‌های AGENTS.md دربارهٔ stampede رجیستری به آن تکیه
می‌کنند، و `fetch-timeout=300000` که با توضیح مفصل برای رفع شکست واقعی build روی
لینک کند تعاونی اضافه شد — **هیچ‌کدام اعمال نمی‌شوند**. افتِ خاموشِ ارتقای
pnpm ۱۰→۱۱، نه چیزی مربوط به آینده.

> 🔴 **تصحیح ۱۴۰۵/۰۷/۰۷ (`CORE-M2`) — نسخهٔ اول این بند دو فایل را یکی گرفته بود.**
> `fetch-timeout=300000` و `ignore-scripts=true` در **`docker/.npmrc`**اند، نه در
> `.npmrc` ریشه. دو فایل **عمداً واگرا**ند و این را باید قبل از هر مهاجرتی دانست:
>
> | کلید | `.npmrc` (هاست) | `docker/.npmrc` (build) |
> |---|---|---|
> | `ignore-scripts` | `false` | `true` |
> | `enable-pre-post-scripts` | `true` | `false` |
> | `fetch-retry-maxtimeout` | `120000` | `60000` |
> | `fetch-timeout` | ندارد | `300000` |
>
> **پس «همه را به `pnpm-workspace.yaml` منتقل کن» برای این چهار کلید غلط است** —
> `pnpm-workspace.yaml` یک فایل است و هر دو محیط از آن می‌خوانند، پس انتقال این‌ها
> واگرایی عمدی را روی یک مقدار جمع می‌کند و رفتار build را بی‌صدا عوض می‌کند. فقط
> کلیدهایی منتقل می‌شوند که **در هر دو یکسان**اند: `nodeLinker`،
> `networkConcurrency`، `fetchRetries`. بقیه به مکانیزم خودشان در build نیاز دارند
> (متغیر محیطی یا فلگ CLI به‌ازای هر `RUN`، همان کاری که برای `--trust-lockfile`
> شده است).
>
> و `ignore-scripts` اصلاً مهاجرت نمی‌خواهد: در pnpm ۱۱ جانشینش **`allowBuilds`**
> است، که از قبل در `pnpm-workspace.yaml` هست و **کار می‌کند** (camelCase، جای
> درست). آن دو خط `.npmrc` بازماندهٔ مکانیزم قبلی‌اند، نه تنظیمی که گم شده باشد.

**سه — تایپ‌اسکریپت دو major هم‌زمان نصب دارد**، `5.9.3` و `6.0.3`، هر دو در
`node_modules/.pnpm`.

## ۱. وضعیت — ۱۴۰۵/۰۷/۰۶

| بسته | ما | آخرین پایدار | حکم |
|---|---|---|---|
| `prisma` (CLI) | ۷٫۸٫۰ | ۷٫۱۰٫۰ (تگ `prev`)؛ `latest`=`8.0.0-rc.17` | **اکنون** — و از `"*"` درآورید |
| `@prisma/client` · `adapter-pg` · `client-runtime-utils` | ۷٫۸٫۰ | ۷٫۱۰٫۰ | **اکنون** |
| پریزما ORM 8 (کل) | — | RC از ۲۰۲۶-۰۸-۱۷ | **رها** — بخش ۲ |
| `typescript` | ۵٫۹٫۳ **و** ۶٫۰٫۳ | ۷٫۰٫۲ (۲۰۲۶-۰۷-۰۸) | **برنامه** — روی ۶٫۰٫۳ یکسان؛ ۷ نه |
| `.npmrc` → `pnpm-workspace.yaml` | ۸ تنظیم مرده | — | **اکنون** — بخش ۰ |
| `next` · `eslint-config-next` | ۱۶٫۲٫۱۰ | ۱۶٫۳٫۶ | **اکنون** (مینور، از قبل `"*"`) |
| `react` · `react-dom` | ۱۹٫۲٫۴ | ۱۹٫۳٫۰ | **اکنون** (مینور) |
| `tailwindcss` | ۴٫۲٫۱ | ۴٫۳٫۳ | **اکنون** (مینور) |
| `zod` | ۴٫۳٫۶ + یک `^3.22.4` | ۴٫۶٫۵ | **اکنون** — بخش ۴ |
| `@tanstack/react-query` | ۵٫۹۰٫۲۱ | ۵٫۱۰۴٫۰ | **اکنون** (مینور) |
| `typescript-eslint` (override) | ۸٫۵۶٫۰ | ۸٫۷۰٫۱ | **اکنون** (مینور) |
| Node (ایمیج پایه) | `node:22-bookworm` | ۲۴ Active LTS؛ ۲۲ EOL ۲۰۲۷-۰۴-۳۰ | **برنامه** |
| `pnpm` | ۱۱٫۵٫۰ | ۱۲٫۶٫۰ | **برنامه** (بعد از بخش ۰) |
| `eslint` | ۹٫۳۹٫۴ | ۱۰٫۱۱٫۰ | **برنامه** |
| `@nestjs/*` | ۱۱ | ۱۲٫۱٫۰ | **برنامه** (۲ سرویس) |
| `next-auth` | ۴٫۲۴٫۱۳ | ۴٫۲۴٫۱۵؛ Auth.js v5 پایدار | **برنامه** — تأیید شد ۱۴۰۵/۰۷/۰۷ |
| `@tanstack/react-table` | ۸٫۲۱٫۳ | ۹٫۲٫۴ | **رها** — بخش ۴ |
| TypeScript 7 | — | ۷٫۰٫۲ | **رها** — بخش ۳ |

## ۲. پریزما

### پریزما ۸ یک ارتقا نیست، یک ORM دیگر است

راهنمای رسمی [PostgreSQL 7→8](https://www.prisma.io/docs/guides/upgrade-prisma-orm/postgresql):

| | پریزما ۷ (ما) | پریزما ۸ |
|---|---|---|
| آداپتور | `@prisma/adapter-pg` | حذف — اتصال مستقیم در config |
| schema | `generator` + `schema.prisma` | «contract» — `prisma8/contract.prisma` |
| تولید client | `prisma generate --config …` | `prisma contract emit` |
| اعمال مهاجرت | `prisma migrate deploy` | `prisma db migrate --advance-ref db` |
| config | `defineConfig` از `prisma/config` | `definePrismaConfig` + `@prisma/orm-postgres/config` |
| کوئری | `db.user.findMany({ include: … })` | `db.orm.public.User.include(…).all()` |

هزینه برای این مخزن، شمرده‌شده: **۹ schema، ۶۹۰۱ خط، ۱۳۰ دایرکتوری مهاجرت،
۱۳۳۲ فراخوان کوئری در ۱۵۸ فایل.** سطر آخر یعنی هر ۱۳۳۲ تا بازنویسی می‌شوند.

**حکم: تا GA دست نزنید.** بعد از GA هم مسیر رسمی «کنار هم» است (۷ و ۸ روی یک
دیتابیس، route به route) و باید روی **یک اپ** پایلوت شود، نه نُه‌تا.

### اکنون: ۷٫۸٫۰ → ۷٫۱۰٫۰. و `"*"` می‌مانَد — تصمیم سعید، ۱۴۰۵/۰۷/۰۷

این نقشه در نسخهٔ اول پیشنهاد کرده بود هر چهار بستهٔ پریزما از `"*"` به `~7.10.0`
بسته شوند. **سعید ردش کرد و راه بهتری گذاشت:** سیاست `"*"` سر جایش می‌ماند و
به‌جایش یک **روال ماهانه** می‌آید که ارتقا را عمدی و منظم می‌کند (بخش ۵).

منطقش درست است: هدف اصلی «عقب نماندن» است، و بستنِ نسخه آن هدف را قربانی می‌کند تا
جلوی خطری را بگیرد که یک چک ماهانه هم می‌گیردش. ولی یک تلهٔ **امروزی** باقی می‌ماند
که باید بشناسیدش:

> ⚠️ تا وقتی پریزما ۸ به GA نرسیده، `pnpm update --latest` روی بسته‌های پریزما
> **CLI ی RC را روی کلاینت v7 می‌نشاند**. قبل از هر بمپ پریزما یک‌بار
> `npm view prisma dist-tags` بزنید؛ اگر `latest` پیشوند `-rc` داشت، صریح
> `prisma@7.10.0` نصب کنید. اولین چیزی که روال ماهانه چک می‌کند همین است.

ترتیب و فایل‌هایی که دست می‌خورند:

1. `pnpm update --latest prisma @prisma/client @prisma/adapter-pg @prisma/client-runtime-utils`
   سپس لاک‌فایل را ببینید و **مطمئن شوید `prisma` روی ۷٫۱۰٫۰ است نه RC**. اگر RC آمد:
   `pnpm add -D prisma@7.10.0 -w`.
2. `.prisma-engines/` — دو باینری `schema-engine-debian-openssl-3.0.x` و
   `libquery_engine-debian-openssl-3.0.x.so.node` با ۷٫۱۰٫۰ هم‌نسخه شوند (فرمت در
   ۷٫x عوض نشده، checksum مهم است).
3. سه جایی که **نباید** تغییر کنند و اگر لازم شد یعنی فرضِ این نقشه غلط بوده:
   `prisma.config.<app>.ts` (۹ فایل + `services/ai-print-api/prisma.config.ts`)؛
   `apps/<app>/lib/db.ts` (۹ فایل، الگوی `new PrismaClient({ adapter: new PrismaPg(…) })`)؛
   و `outputFileTracingIncludes` در `apps/<app>/next.config.ts` — مسیر `@prisma/<app>-client`
   از بلوک `generator` خودمان می‌آید نه پیش‌فرض پریزما. اگر `defineConfig` هشدار
   deprecation داد، همان‌جا بایستید و گزارش کنید.
4. `docker/prod/Dockerfile` خط ۱۶۴ (`pnpm --filter=@atlas/database deploy --prod
   /prisma-runtime`) دست‌نخورده — ولی **اینجا اولین جایی است که ناهماهنگی نسخهٔ
   CLI/client می‌ترکد**، پس build واقعی معیار پذیرش است.

**راستی‌آزمایی، با اسکریپت‌های موجود** (قاعدهٔ `DATABASE_MIGRATIONS.md` سر جایش است —
هیچ دستور خام prisma به‌ازای اپ): `pnpm --filter @atlas/database db:generate:all`
(هر ۹ client) → `cd apps/<app> && npx tsc --noEmit` (به‌ازای هر اپ) →
`./scripts/deploy/turbo-build.sh etebar` (ایمیج prod یک اپ).

**برگشت:** `git checkout pnpm-lock.yaml packages/core/database/package.json` و
`pnpm install --frozen-lockfile`. هیچ مهاجرت دیتابیسی در این گام نیست، پس برگشت فقط
کد است؛ اگر `.prisma-engines/` عوض شد، آن را هم برگردانید.

## ۳. تایپ‌اسکریپت

### یافته: نه ۹ اعلان، بلکه ۶ specifier و دو major نصب‌شده

شمارش روی ۸۰ فایل `package.json` (بدون `node_modules`/`vendor`): `5.9.3` ×۱۵ ·
`^5.7.3` ×۱۱ · `~6.0.3` ×۷ · `^5.9.3` ×۶ · `~5.9.3` ×۲ · `^5.3.3` ×۱. عدد «۹ حالت»
از grep می‌آمد که ویرگول انتهای خط را حالت جدا می‌شمرد. ولی نتیجه بدتر از آن است:
**هر هفت `~6.0.3` در `packages/aatilis/*`اند** (`aapanel`، `ai-site`، `iranserver`،
`monitoring`، `woocommerce`، `wp-cli`، `zibal`) و `node_modules/.pnpm` واقعاً
`typescript@5.9.3` و `typescript@6.0.3` را کنار هم دارد — یعنی `zibal` با TS ۶
تایپ‌چک می‌شود و اپی که import اش می‌کند با TS ۵٫۹.

### TS را زیر سیاست `"*"` ببریم؟ — نه. توصیه: `~6.0.3` ثابت

تفاوت با پریزما: پریزما در زمان اجرا و در یک اپ می‌شکند؛ کامپایلر **هم‌زمان هر ۲۷
پروژه را**. TS ۶ خودش نمونه است — strict پیش‌فرض شد و ES5 حذف شد
([اعلان TS ۶٫۰](https://devblogs.microsoft.com/typescript/announcing-typescript-6-0/))،
یعنی build هایی که در ۵٫۹ پاس می‌شدند در ۶٫۰ رد می‌شوند. این مخزن از قبل
`strict: true` دارد و هیچ tsconfig ای target زیر ES2017 ندارد (۷×ES2017، ۴×ES2020،
۲×ES2022، ۱۶×ES2023) — هر دو مانع اصلی برطرف‌اند، ولی باید **یک بار سنجید نه خودکار
بلعید**؛ `tsc --ts6-migration` گزارش پیش از اقدام می‌دهد. ریسک `"*"` هم عینی است:
تگ `latest` تایپ‌اسکریپت امروز `7.0.2` است و یک `pnpm update --latest` سهوی کل مخزن
را به TS ۷ می‌برد — که طبق بند بعد اصلاً نصب نمی‌شود.

### TS ۷: آماده نیست — با شاهد

۷٫۰٫۲ پایدار است (۲۰۲۶-۰۷-۰۸) و کامپایلر Go ۸ تا ۱۲ برابر سریع‌تر
([اعلان TS ۷٫۰](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/))،
ولی **بدون API برنامه‌نویسی**؛ آن API قرار است در ۷٫۱ بیاید. اثر عملی روی این مخزن:

```
$ npm view typescript-eslint@8.70.1 peerDependencies
{ "eslint": "^8.57.0 || ^9.0.0 || ^10.0.0",
  "typescript": ">=4.8.4 <6.1.0" }
```

`typescript-eslint` کنار TS ۷ **اصلاً نصب نمی‌شود** — و این مخزن ۱۲ override برای
`@typescript-eslint/*` دارد و `next lint` رویشان می‌نشیند. مایکروسافت بستهٔ سازگاری
`@typescript/typescript6` (باینری `tsc6`) را برای همین منتشر کرده. **حکم: TS ۷ تا
انتشار ۷٫۱ و باز شدن peer range رها؛** معیار بازبینی یک دستور است:
`npm view typescript-eslint peerDependencies`. حافظهٔ پروژه که TS ۷ را «blocked on
ecosystem» ثبت کرده بود هنوز درست است، فقط دلیلش عوض شده — قبلاً منتشر نشده بود،
حالا منتشر شده و مانع، ابزارهاست.

**گام:** یکسان‌سازی هر ۴۲ اعلان روی `~6.0.3`، **در کارتی جدا و بعد از
`tsc --ts6-migration`**؛ سپس `typescript` را در `pnpm-workspace.yaml` → `overrides`
بگذارید تا drift برنگردد (همان مکانیزم `@typescript-eslint/*`).

## ۴. بقیه — فقط جایی که اقدامی هست

**pnpm ۱۱ → ۱۲.** بازنویسی Rust، لاک‌فایل و دستورها سازگار
([pnpm 12.0](https://pnpm.io/blog/releases/12.0)). یک رفتار تازه مستقیماً به بخش ۰
می‌خورد: تنظیمات ناشناخته در `pnpm-workspace.yaml` دیگر بی‌صدا نادیده گرفته نمی‌شوند.
**ترتیب مهم است: اول تنظیمات مردهٔ `.npmrc` را منتقل کنید** — که خودش «اکنون» است و
به pnpm ۱۲ ربطی ندارد — **بعد pnpm ۱۲.** ولی فقط سه کلید منتقل می‌شوند
(`nodeLinker: isolated`، `networkConcurrency: 4`، `fetchRetries: 3`)؛ `fetchTimeout`
و `ignoreScripts` **نه** — دلیلش در کادر تصحیح بخش ۰ است و کارت باید آن را خوانده
باشد وگرنه build را می‌شکند.

**وضعیت ۱۴۰۵/۰۷/۰۷:** این مهاجرت **انجام نشده**. چیپی که `CORE-M1` فرستاد کامیتی
نگذاشت و `pnpm config get` هنوز روی هر شش کلید `undefined` می‌دهد (بازبینی‌شده).
یک نکتهٔ عملیاتی برای کارتش: راستی‌آزمایی‌اش یک `pnpm install` واقعی لازم دارد که
`node_modules` را از نو می‌چیند، پس **در پنجرهٔ انحصاری** اجرا شود — وقتی هیچ نشست
دیگری روی مخزن typecheck یا build نمی‌کند.

**Node ۲۲ → ۲۴.** هر سه Dockerfile روی `node:22-bookworm`اند؛ ۲۲ در Maintenance است
(EOL ۲۰۲۷-۰۴-۳۰)، ۲۴ Active LTS (EOL ۲۰۲۸-۰۴-۳۰)، و لپ‌تاپ خودش روی `v24.12.0`.
ضمناً **هیچ `package.json` در کل مخزن فیلد `engines` ندارد** — «Node ≥ 22»ی که
AGENTS.md می‌گوید هیچ‌جا اعمال نمی‌شود. اقدام: `engines.node: ">=24"` در ریشه، و سه
`FROM` در `docker/prod/Dockerfile`، `Dockerfile.api`، `docker/core/Dockerfile`.

**ESLint ۹ → ۱۰.** سازگاری طرفین اوکی است (`eslint-config-next@16.3.6` →
`eslint: ">=9.0.0"`؛ `typescript-eslint@8.70.1` → `^10.0.0` را می‌پذیرد). مانع، خود
مخزن است: بلوک `overrides` درخت ESLint ۹ را میخ‌کوب کرده (`@eslint/js: 9.39.4`،
`eslint-scope`، `espree`، `@eslint/core` و ۱۰ تای دیگر). کارت تمیزکاری override، نه بمپ.

**NestJS ۱۱ → ۱۲.** فقط `services/ai-print-api` و `services/kalapix-api` (به‌اضافهٔ
`packages/core/nestjs` و `packages/core/crypto`). بسته‌ها ESM شده‌اند ولی اپ‌های
CommonJS کار می‌کنند؛ API قدیمی health indicator حذف شده؛ codemod رسمی `nest upgrade`
هست ([NestJS v12](https://trilon.io/blog/nestjs-12-is-now-available)). یک کارت per سرویس.

**next-auth ۴ → Auth.js v5.** v5 پایدار است و جفت `next-auth@4` با Next ۱۶ + React ۱۹
رسماً پشتیبانی‌شده نیست. ارزان نیست: پیشوند env از `NEXTAUTH_` به `AUTH_` و نام کوکی
سشن از `next-auth.session-token` به `authjs.session-token` — یعنی **همهٔ سشن‌های فعال
روی هر سه محیط prod باطل می‌شوند**. `@auth/core@^0.40.0` از قبل در دو بسته هست.
**تصمیم سعید ۱۴۰۵/۰۷/۰۷: انجام شود.** عین جمله‌اش: «یک ورود اضافی می‌ارزه به
به‌روز بودن و کامل بودن app ها.» پس باطل‌شدن سشن‌ها بلاک‌کننده نیست و لازم نیست
پنجرهٔ گذار پیچیده‌ای طراحی شود — کاربرها یک‌بار دوباره وارد می‌شوند.

آنچه هنوز باز است **گزینه** است نه مجوز: Auth.js v5 یا Better Auth. یک نشست جدا
لازم دارد که هر دو را در برابر چیزی که این مخزن واقعاً استفاده می‌کند بسنجد —
`createAuthOptions` مشترک، JWT، RBAC، و احراز هویت ظهل در etebar — و بعد مسیر
مهاجرت را کارت کند. تا آن نشست، این ردیف «برنامه» است نه «اکنون».

**`@tanstack/react-table` ۸ → ۹: رها.** v9 بازنویسی است (`useReactTable`→`useTable`،
row model ها در `tableFeatures()`، `data`/`columns` فقط‌خواندنی، state از
`table.store`). دلیل مخصوص ما: همهٔ جدول‌ها از Metronic/shadcn کپی شده‌اند و سازگاری
shadcn با v9 هنوز باز است — مهاجرت زودهنگام یعنی واگرایی از منبعی که قاعدهٔ «کپی کن،
بازنویسی نکن» رویش بنا شده.

**`zod`.** یک `^3.22.4` باقی‌مانده در `packages/core/sms/package.json` در حالی که ۱۴
جای دیگر روی `4.3.6`اند. همان drift، در مقیاس کوچک‌تر.

## ۵. روال ایستا — تا دوباره عقب نیفتیم

**تصمیم سعید ۱۴۰۵/۰۷/۰۷: این یک روال ماهانهٔ زمان‌بندی‌شده است، نه یادآوری دستی.**
هر ماه خودش اجرا می‌شود، گزارش را به سعید می‌دهد، و اگر کاری لازم بود **خودش تسک
می‌سازد** — کسی قرار نیست یادش بماند.

مکانیزمش یک *scheduled task* ماندگار است در `~/.claude/scheduled-tasks/`، نه چیپ و
نه `CronCreate` (آن یکی فقط داخل همان نشست زنده است و بعد از ۷ روز منقضی می‌شود).
یعنی روی دیسک می‌نشیند، پرامپت خودش را دارد، و مستقل از این نشست اجرا می‌شود.

خروجی یک جدول که مستقیم در چت خوانده شود (ذخیره نشود؛ سند ماندگار همین فایل است)،
و چهار چیز را چک کند:

0. **تلهٔ prerelease، اول از همه** — هر بستهٔ زیرساختی که تگ `latest` اش
   `-rc`/`-beta`/`-alpha` است. امروز `prisma` دقیقاً همین است و چون سیاست `"*"`
   عمداً باز مانده، این چک همان چیزی است که جایش را می‌گیرد.

1. **عقب‌ماندگی** — برای فهرست ثابت بسته‌های زیرساختی (ستون اول جدول بخش ۱) نسخهٔ
   resolve شده در `pnpm-lock.yaml` را با `npm view <pkg> dist-tags` مقایسه و فاصلهٔ
   major/minor را چاپ کند.
2. **تلهٔ prerelease** — هر بسته‌ای که تگ `latest` اش `-rc`/`-beta`/`-alpha` است را
   جدا و پررنگ گزارش کند. دقیقاً همان چیزی که امروز روی `prisma` افتاده و کسی ندید.
3. **drift داخلی** — هر وابستگی‌ای که در بیش از یک `package.json` با specifier متفاوت
   اعلام شده، با فهرست فایل‌ها. همان چیزی که TS را به دو major رساند.

بند چهارم مال checklist است نه اسکریپت: **هر بار pnpm major عوض شد، `pnpm config get`
را روی تک‌تک کلیدهای `.npmrc` بزنید.** یافتهٔ بخش ۰ بدون این چک پیدا نمی‌شد — و تا
امروز پیدا نشده بود.

## آنچه تأیید نشد

- **تاریخ GA پریزما ۸** — هیچ تاریخ اعلام‌شده‌ای پیدا نشد؛ سری RC از ۲۰۲۶-۰۸-۱۷ باز است.
- **تغییر امضای `defineConfig` در ۷٫۱۰٫۰** — changelog ۷٫۹→۷٫۱۰ خوانده نشد؛ اولین
  `db:generate:all` بعد از بمپ معیار است.
- **عمدی‌بودن RC روی تگ `latest`** — نشستن `prev` روی ۷٫۱۰٫۰ نشان می‌دهد عمدی است،
  ولی جایی رسماً توضیح داده نشده.
