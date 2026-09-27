# چک‌لیست ساخت اپ جدید — نقاط لمس مونوریپو

> همراه [`NEW_APP.md`](./NEW_APP.md) (فرایند)، [`PROMPTS.md`](./PROMPTS.md) (پرامپت و مدل)
> و [`PITFALLS.md`](./PITFALLS.md) (تله‌های فرایندی + چک‌لیست بازبینی نشست).
> این‌جا فقط **«چه فایل‌هایی باید لمس شوند»** است. همه‌جا `<app>` را با نام اپ و
> `<APP>` را با نام بزرگ آن جایگزین کن (`bazaar` / `BAZAAR`).
>
> منبع: نقاط لمس واقعی `apps/bazaar` — استخراج‌شده از خود مخزن، نه از حافظه.

---

## گام ۰ — انتخاب‌های پیش از هر فایل

- [ ] **نام اپ.** تغییرش الان ارزان است، بعد از migration گران.
- [ ] **پورت آزاد.** بررسی: `grep -n "':3000'" docker-compose.dev.yml`
      وضعیت ۱۴۰۵/۰۷/۰۵ — گرفته: `3002` etebar · `3003` payroll · `3004` ai-print ·
      `3005` aatilis-panel · `3006` mizban · `3007` bazaar · `3008` onboarding-uzify ·
      `3009` vakil-yar (container) · `3010` vakil-yar (local dev) · `3011` kalapix (+ `3012`–`3014`، `3016`–`3018` prod).
      **رزرو شده:** `3015` (shaback) · `3019` (smart-org).
      **آزاد بعدی: `3021`.** (تنبیه: پورت‌های هر app در فایل‌های compose مخصوصش هم گرفته می‌شوند.)
      تأیید:
      `grep -rhoE '\b30[0-9]{2}\b' docker-compose*.yml apps/*/package.json | sort -u`
- [ ] **اپ مرجع برای کپی.** پیش‌فرض `apps/etebar` (کامل‌ترین auth) + `apps/mizban`
      (تمیزترین اسکلت). **`apps/kalapix` را کپی نکن** — دسترسی مستقیم Prisma ندارد،
      پروکسی نازکی روی `services/kalapix-api` است.
- [ ] **آیا سرویس API جدا لازم است؟** اگر منطق سنگین/صف/اسکرپینگ دارد →
      `services/<app>-api` مثل کالاپیکس. وگرنه route handler مستقیم به Prisma
      مثل بازار. **پیش‌فرض: نه.**

---

## بخش A — زیرساخت دیتابیس (نشست A)

- [ ] `packages/core/database/prisma/<app>/schema.prisma`
      - بلاک `generator` با `output = "../../../../../node_modules/@prisma/<app>-client"`
      - بلاک `datasource` **بدون `url`** (الزام Prisma 7 — آدرس در `prisma.config` است)
      - مدل `User` با شکل دقیق `AuthDbUser` (`packages/core/auth/lib/types.ts`):
        `id/email/phone/password/name/role/organizationId/isActive/lastLoginAt`
      - مقادیر enum `Role` باید **زیرمجموعهٔ `AtlasRole`** بمانند
      - قیمت/مبلغ: **`Int // تومان`**، نه `Decimal` — `Prisma.Decimal` از مرز
        route handler به کامپوننت کلاینت تمیز serialize نمی‌شود
      - یکتایی چندمستأجری: `@@unique([organizationId, X])`، نه یکتای سراسری

- [ ] `packages/core/database/prisma.config.<app>.ts` — از `prisma.config.mizban.ts`
      کپی کن (نه kalapix؛ آن فیلد `seed` ندارد). شکل:
      ```ts
      export default defineConfig({
        schema: 'prisma/<app>/schema.prisma',
        datasource: { url: process.env.<APP>_DATABASE_URL ?? 'postgresql://build:build@localhost:5432/build' },
        migrations: { path: 'prisma/<app>/migrations', seed: 'tsx prisma/<app>/seed.ts' },
      })
      ```
      > fallback به placeholder عمدی است: `prisma generate` باید موقع build داکر
      > بدون `DATABASE_URL` واقعی کار کند.

- [ ] `packages/core/database/package.json` — چهار خط، دقیقاً طبق الگوی موجود:
      ```json
      "db:generate:<app>": "prisma generate --config prisma.config.<app>.ts",
      "db:migrate:<app>":  "prisma migrate dev --config prisma.config.<app>.ts --name",
      "db:push:<app>":     "prisma db push --config prisma.config.<app>.ts",
      "db:seed:<app>":     "tsx prisma/<app>/seed.ts"
      ```
- [ ] `packages/core/database/prisma/<app>/seed.ts` — یک `Organization` + یک کاربر
      `SUPER_ADMIN` با رمز هش‌شده (`bcryptjs`). رمز موقت در کنسول چاپ شود.
- [ ] `apps/<app>/prisma/schema.prisma` — **کپی app-local، الزام**
      [`../DATABASE_MIGRATIONS.md`](../DATABASE_MIGRATIONS.md). باید sync بماند.
- [ ] `.env.development` — `<APP>_DATABASE_URL` و `<APP>_NEXTAUTH_URL`
      (بالای دومی کامنت تلهٔ ۱ را بگذار). ⚠️ این فایل gitignore است — کامیت نمی‌شود.
- [ ] `docker/postgres/init-databases.sh` — `<app>_db` را اضافه کن.
      **این قدم مرتب فراموش می‌شود**: `db push` دیتابیس نبوده را خودش می‌سازد، پس در
      dev سکوت می‌کند و روی ماشین تازه می‌شکند. `bazaar_db` چهار ماه بعد از ساخته
      شدن اپ کشف و اضافه شد — نمونهٔ دقیق همین سکوت.

**تست بخش A — روی هاست، نه داخل کانتینر:**
```bash
pnpm install
pnpm --filter @atlas/database db:generate:<app>
docker compose -f docker-compose.dev.yml up -d db
pnpm --filter @atlas/database db:push:<app>
pnpm --filter @atlas/database db:seed:<app>
```
هر پنج بدون خطا + جدول‌ها واقعاً در `<app>_db` باشند (با `psql` تأیید کن).

---

## بخش B — اسکلت اپ (نشست B)

- [ ] `apps/<app>/package.json` — از `apps/mizban/package.json` کپی، نام
      `@atlas/<app>`، پورت در `dev` و `start`. وابستگی‌های بی‌ربط حذف شوند.
      **صریحاً اضافه کن:** `@atlas/auth` (mizban ندارد — auth خودش را دارد) و
      هر پکیج `@atlas/*` که واقعاً لازم داری (`persian-date`، `persian-text`، …).
      > در بازار نبودِ `@atlas/persian-date` نشست موازی را بلاک کرد. هر پکیج
      > `@atlas/*` که اضافه می‌کنی، باید در `next.config.ts` → `transpilePackages`
      > و `tsconfig.json` → `paths` هم بیاید.

- [ ] `apps/<app>/lib/db.ts` — از `apps/mizban/lib/db.ts`؛ همه‌جا
      `@prisma/<app>-client` و `<APP>_DATABASE_URL`.
- [ ] **auth، از `apps/etebar`** (کامل‌ترین پیاده‌سازی مخزن):
      - `lib/auth.ts` — همان `createAuthOptions({ db })` از `@atlas/auth`
      - `app/api/auth/[...nextauth]/route.ts`
      - `types/next-auth.d.ts` — ⚠️ `Role` را از **`@prisma/<app>-client`** import کن،
        نه از `@atlas/database` (آن export کهنه/شکسته است)
      - صفحهٔ ورود از `app/(auth)/login/` — فقط ایمیل/رمز؛ OTP و reset را کپی نکن
- [ ] `app/api/health/route.ts` — از `apps/etebar`. **کالاپیکس این فایل را ندارد**؛
      نبودش یعنی healthcheck داکر ۴۰۴.
- [ ] پوستهٔ اپ از `apps/mizban`: `app/layout.tsx` · `app/providers.tsx` ·
      `providers/i18n-provider.tsx` · `i18n/messages/{fa,en}.json` ·
      `config/settings.config.ts` · `config/menu.ts` · `styles/` ·
      `next.config.ts` · `tsconfig.json` · `postcss.config.mjs` · `eslint.config.js`
      - `<html dir="rtl">` فقط در `app/layout.tsx` (قانون ۱۲ `AGENT_TEMPLATE`)
      - i18next **واقعی** راه‌اندازی شود، نه `DirectionProvider` خالی — وگرنه
        رشته‌های `@atlas/ui` به انگلیسی fallback می‌کنند (گپ فعلی `ai-print`)
- [ ] **layout نهایی Metronic را همین‌جا انتخاب و کپی کن** (مثلاً `layout-14` از
      `vendor/metronic/metronic-tailwind-react-starter-kit/`) — نه بعد از ۱۵ فاز.
      این گران‌ترین درس بازار بود.
- [ ] `docker-compose.dev.yml` — یک بلاک سرویس، کپی از بلاک `mizban`:
      ```yaml
      build: { context: ., dockerfile: docker/dev/Dockerfile, args: { APP_NAME: <app> } }
      container_name: atlas-<app>-dev
      user: "1000:1000"
      env_file: [.env.development]
      environment:
        <APP>_DATABASE_URL: "postgresql://atlas:atlas@db:5432/<app>_db"
        NEXTAUTH_URL: "${<APP>_NEXTAUTH_URL}"      # ← تلهٔ ۱، پایین بخوان
      ports: ['<PORT>:3000']
      depends_on: { core: {condition: service_healthy}, db: {condition: service_healthy} }
      ```
      `docker/dev/Dockerfile` کاملاً عمومی است (`ARG APP_NAME`) — **Dockerfile جدید لازم نیست.**
- [ ] `package.json` ریشه — `"dev:<app>": "pnpm --filter @atlas/<app> dev"`
- [ ] `.claude/launch.json` — یک configuration با نام و پورت اپ
- [ ] `pnpm-workspace.yaml` — **دست نزن**، گلاب `apps/*` خودکار می‌گیرد

**تست بخش B:**
```bash
pnpm install                                              # روی هاست، الزامی
docker compose -f docker-compose.dev.yml up -d <app>
curl -s -o /dev/null -w '%{http_code}' localhost:<PORT>/api/health   # باید 200
```
سپس **در مرورگر** صفحهٔ ورود را باز کن و با کاربر seed واقعاً وارد شو.
۲۰۰ گرفتن `/api/health` تأیید نیست — در بازار همان لحظه `/login` ۵۰۰ می‌داد.

---

## بخش C — اولین برش عمودی (نشست C)

- [ ] `apps/<app>/app/<feature>/**` — صفحه، از Metronic کپی‌شده طبق جدول نگاشت
- [ ] `apps/<app>/app/api/<feature>/**` — route handlerها
- [ ] تاریخ‌ها با `toJalali` از `@atlas/persian-date` (قانون ۷ `AGENT_TEMPLATE`)
- [ ] ریسپانسیو: `hidden lg:block` جدول + `lg:hidden` گرید کارت، **از یک state و
      یک منبع داده** — `DataGrid` دو رندرر داخلی ندارد
- [ ] `data-testid` روی عناصر کلیدی — سلکتور متن فارسی برای تست شکننده است
- [ ] تست زنده: ساخت / ویرایش / حذف / حالت خطا، روی داده‌ی واقعی در مرورگر

---

## بخش D — پیش از اولین استقرار

- [ ] `docker-compose.prod.yml` — پروفایل اپ (اگر استقرار ابری است)
      یا `docker-compose.<app>-standalone.yml` (اگر on-prem خودبسنده است، مثل بازار)
- [ ] **زنجیرهٔ migration از صفر اجرا شود.** روی دیتابیس خالی تست کن:
      ```bash
      pnpm --filter @atlas/database db:migrate:<app> --name check
      ```
      در بازار یک migration به جدولی اشاره می‌کرد که در migration بعدی ساخته
      می‌شد → **نصب روی هر ماشین تازه ناممکن بود** و تا نشست ممیزی دیده نشد.
- [ ] اگر سرویس **Node خالی** داری (NestJS/worker): ممیزی پکیج‌های core که `main`
      را به سورس `.ts` می‌دهند — بخش «الگوی سیستماتیک» در `docs/bazaar/NOTES.md`.
      در دیپلوی کالاپیکس پنج کرش پشت‌سرهم از همین ریشه بود.
- [ ] `seed-prod` پارامتری باشد (نام/اسلاگ سازمان، ایمیل ادمین، فلگ ماژول‌ها) —
      نه هاردکد برای اولین مشتری
- [ ] رانبوک استقرار در `docs/<app>/deployment/ONPREM.md`

---

## بخش E — مستندات (موازی، از روز اول)

- [ ] `docs/<app>/INDEX.md` — **اول بنویس، نه آخر**؛ با بخش «⚠️ پیش از هر کاری»
- [ ] `docs/<app>/README.md` · `ROADMAP.md` (منبع حقیقت وضعیت) · `PLAN.md` · `NOTES.md`
- [ ] `AGENTS.md` ریشه — اگر اپ قرارداد مخصوص خودش دارد
- [ ] `docs/core/ROADMAP.md` — اگر این اپ چیزی در `packages/core` عوض کرد

---

## بخش F — بازبینی، بعد از هر نشست

**این بخش را برای هر نشستی که چیزی تحویل می‌دهد اجرا کن — چه اپ جدید، چه فاز فیچر.**
گزارش نشست عکس لحظه‌ای است؛ دو بار (در `wp-cli` و در `aatilis-panel`) گزارش با واقعیت
نخواند. شرح: [`PITFALLS.md`](./PITFALLS.md) ت۱.

- [ ] `git status --short` — کار واقعاً کامیت شده؟ چیزی خارج از دامنه stage نشده؟
- [ ] `git ls-files <مسیر تحویلی> | wc -l` — صفر یعنی untracked مانده
- [ ] `pnpm --filter <pkg> build` و `test` را **خودم** اجرا کردم؟
- [ ] هر عددی که گزارش شده، دو طرفش هم‌مبنا بوده؟ (ت۴ — نسخه/کامیت هر دو را چاپ کن)
- [ ] هر واقعیتی که از پیام کامیت یا سند برداشته شده، با خود کد چک شده؟ (ت۳)
- [ ] چیزی بیرون از مخزن نمانده — کانتینر، `/tmp`، فایل gitignore؟ (ت۵)
- [ ] سند پلن/`ROADMAP.md` با نتیجهٔ **واقعی** به‌روز شده، نه با نتیجهٔ مورد انتظار؟
- [ ] پکیج/اپ جدید با **همسایه‌هایش** هم‌شکل است (نه با ریشه)؟ نسخهٔ TypeScript،
      شکل `main`/`exports`، و اسکریپت‌ها را با پکیج بغل‌دستی مقایسه کن، نه با `package.json` ریشه

---

## تله‌هایی که این چک‌لیست از آن‌ها آمده

| # | تله | علامتش |
|---|---|---|
| ۱ | `${VAR}` در Compose از `env_file:` خوانده **نمی‌شود** | `NEXTAUTH_URL` خالی → `Invalid URL` → صفحهٔ لاگین ۵۰۰. حل: symlink ریشه `.env -> .env.development` |
| ۲ | `pnpm install` روی هاست فراموش شود | کانتینر با module-not-found بالا می‌آید (`node_modules` از هاست mount است) |
| ۳ | `<app>_db` در `init-databases.sh` نباشد | در dev سکوت، روی ماشین تازه می‌شکند |
| ۴ | پکیج `@atlas/*` بدون `transpilePackages` + `paths` | build اپ می‌شکند |
| ۵ | `Role` از `@atlas/database` import شود | تایپ کهنه/شکسته — از `@prisma/<app>-client` بگیر |
| ۶ | «بیشینه + ۱» زیر بار هم‌زمان | سه بار در بازار. الگو: `pg_advisory_xact_lock` |
| ۷ | دوربین روی `http://192.168.x.x` | `getUserMedia` مبدأ امن می‌خواهد — کد باید تشخیص بدهد نه کرش کند |

---

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۶/۱۲
