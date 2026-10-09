# شبک در اطلس — پلن مهاجرت فرانت + رشد پلتفرم

> **منبع حقیقت‌ها:** وضعیت فازها → [`ROADMAP.md`](./ROADMAP.md) · تعریف «هیچ‌چیز گم نشد» →
> [`COVERAGE.md`](./COVERAGE.md) · پکیج‌های هسته → [`PACKAGES.md`](./PACKAGES.md) · این سند → تصمیم‌ها و تله‌ها.
> این سند با تغییر وضعیت به‌روز **نمی‌شود**؛ فقط با تغییر تصمیم.
>
> **مبدأ:** `/home/saeed/projects/shaback` (مخزن جدا) — `frontend/` Next 16 + Metronic 9.3.4 ·
> `backend/` FastAPI. **مقصد:** `apps/shaback` + `packages/features/*` + `packages/api/shaback`.

---

## ۱. تصمیمات تثبیت‌شده

| # | تصمیم | دلیل | سند |
|---|---|---|---|
| D1 | backend پایتون (FastAPI) در مخزن شبک می‌ماند؛ `apps/shaback` فقط با HTTP به آن وصل است. **این پلن backend را منتقل نمی‌کند** | پورت ۲۵ هزار خط سود سرعت/کارایی ندارد؛ ریسک صحت روی پول و انتشار | §۱-۱ پایین |
| D2 | **اول انتقال (فاز A)، بعد استخراج (فاز B)** | ریسک طراحی پکیج با ریسک مهاجرت جمع نشود؛ هر گام با شبک زنده مقایسه‌پذیر است | [`MIGRATE_EXISTING.md`](../core/playbook/MIGRATE_EXISTING.md) §۵ |
| D3 | پکیج ماژول = **headless core + React + Adapter + Slot** | همان پکیج با هر backend کار کند | [`FEATURE_PACKAGES.md`](../core/architecture/FEATURE_PACKAGES.md) |
| D4 | لایهٔ جدید `packages/features/*`؛ کلاینت API در `packages/api/*` | مرز زیرساخت/محصول/backend | همان |
| D5 | پوستهٔ کامل Metronic به‌صورت `@atlas/app-shell` — هر demo/layout قابل افزودن؛ پوستهٔ شبک (بر پایهٔ `demo1`) اولین layout | پخته‌ترین پوستهٔ mobile-first مخزن؛ درس بازار: layout را در فاز ۰ انتخاب کن | [`phases/B2-app-shell.md`](./phases/B2-app-shell.md) |
| D6 | Metronic با **vendor-sync + codemod + صف patch** نگهداری می‌شود (برای `@atlas/ui` و `@atlas/app-shell`) | ارتقای Metronic نشکند و diff دستی نخواهد | [`METRONIC_SYNC.md`](../core/architecture/METRONIC_SYNC.md) |
| D7 | **OpenAPI منبع واحد** + Hey API → `@atlas/api-shaback` | تایپ دست‌نویس امروز واگراست؛ همان spec کلاینت Kotlin می‌سازد | [`API_CONTRACTS.md`](../core/architecture/API_CONTRACTS.md) |
| D8 | ~~موبایل: اندروید **Kotlin + Compose**؛ iOS با **PWA**~~ ← **۱۴۰۵/۰۷/۱۸ جایگزین شد:** Expo / React Native بدون EAS، یک پوستهٔ white-label برای همهٔ اپ‌ها؛ iOS همچنان PWA (ت۱۸ حکمرانی) | ~~متن‌باز بی‌اکانت، فقط mirror Gradle، هدف فقط اندروید~~ هدف حالا «یک پوسته برای همه» است؛ کد TS مشترک و OTA خودمیزبان | [`MOBILE.md`](../core/architecture/MOBILE.md) |
| D9 | **اول دیپلوی master شبک، بعد فریز فرانت قدیم**: baseline = کامیت دیپلوی‌شده؛ فرانت قدیم فقط باگ‌فیکس با ثبت در `PORT_LOG.md`؛ فیچر جدید فقط در اطلس | «هدف متحرک» و «مبنای ناهم‌نسخه» (ت۴ PITFALLS) بسته شود | [`PORT_LOG.md`](./PORT_LOG.md) |
| D10 | فاز A رفتار را **عوض نمی‌کند** (auth با localStorage، axios، zustand همان). بهبودها به فاز B/H می‌روند | parity قابل اثبات بماند | — |
| D11 | Opus: spec پکیج و قضاوت. Sonnet 5 high: کارت‌های اجرایی | [`PROMPTS.md`](../core/playbook/PROMPTS.md) §۱ | — |

### ۱-۱. D1 یک‌بار باز شد و بسته ماند — ۱۴۰۵/۰۷/۰۹

سعید پرسید backend پایتون هم به اطلس بیاید، **با دلیلی که D1 هرگز وزن نکرده بود**: نه
سرعت و نه کارایی، بلکه *دوباره‌کاری جعبه‌ابزار مدیریت* — اینکه `docs/core/ops` و
`scripts/ops/*` فقط در اطلس نصب‌شدنی بودند و هر کارت backend مالیات ترجمه می‌داد.
(نمونهٔ مستندش: کارت ۸ از `BE1` مجبور شد پیشوند `atlas:` اختراع کند تا دو مخزن را در یک
کارت لمس کند.)

**درد واقعی بود؛ جابه‌جایی کد راه‌حلش نبود.** با سه مصرف‌کننده — `atlas-platform` ·
`aatilis_ops` · `shaback` — هیچ‌وقت نمی‌شد همه را در یک مخزن جمع کرد، و
`smart-org/PLAN.md` ت۱۳۴ خودش `aatilis_ops` را «مخزن جدا، فقط خواندن» تعریف کرده.
راه‌حل، تعمیم الگویی بود که `scripts/ops/install-agents.sh` از قبل برای ۸ نقش agent
انتخاب کرده بود: **یک نسخه، نسخه‌گذاری‌شده در git، لینک به سطح کاربر.**

اجرا شد در کارت [`OPS1/01`](../core/ops/tasks/OPS1/cards/01.md) (`3767176f`): همهٔ
اسکریپت‌های `scripts/ops/*` از هر سه مخزن در دسترس‌اند و **یک دفتر پختگی مشترک** دارند.
شرح در [`TOOLKIT.md`](../core/ops/TOOLKIT.md).

**پس D1 سر جایش می‌ماند** و سه چیزی که به آن تکیه دارند دست‌نخورده‌اند:

| | |
|---|---|
| فاز A | مرجع parity زندهٔ `:8000` را لازم دارد (§۷) — A3–A6 صد و پنج مسیر را با آن مقایسه می‌کنند |
| `BE1` | جدول مالکیتش با مسیرهای مخزن شبک نوشته شده و بدون تغییر dispatchable است |
| A8 | پایپ‌لاین دیپلویش از قبل حل‌نشده است ([`RECONCILE.md`](./RECONCILE.md) §۵-۴، بیلد ۳۰۷۲MB روی سقف ۳GB) — یک سرویس پایتون تازه آن تصمیم را سخت‌تر می‌کرد |

**چه‌وقت دوباره باز شود:** بعد از A8، وقتی مخزن شبک فقط backend و docs دارد و انتقال یک
عمل تک‌منظوره است. هر تصمیم Nx/monorepo هم به همان‌جا موکول شد — ریسک اصلی‌اش
`turbo prune --docker` است که در ۴ Dockerfile تولیدی load-bearing است و A8 رویش حساب
می‌کند. **این بند برای این نوشته شده که سه ماه دیگر این بحث از صفر شروع نشود.**

---

## ۲. مبدأ — اندازه‌گیری (۱۴۰۵/۰۶/۲۲، HEAD شبک `9b729c0`)

| مورد | مقدار |
|---|---|
| صفحه (`page.tsx`) | **۱۰۵** — فهرست کامل در `COVERAGE.md` |
| کد TS/TSX واقعی | ~۶۰ هزار خط (+ ۷۴ هزار خط دادهٔ آیکون `components/keenicons`) |
| `components/ui` | ۷۹ فایل: ۵۷ مشترک با `@atlas/ui` (تفاوت عمدتاً import/فرمت) · ۲۲ فقط در شبک که **همه در vendor Metronic هستند** · `file-upload.tsx` **صفر بایت** |
| route handler | ۱ (`app/api/session`) |
| providers | ۱۲ (eitaa · chatwoot · goftino · settings · i18n · query · navigation-loading · support-chat · theme · auth · tooltips · modules(خالی)) |
| stores (zustand) | auth · workspace · navigation · access |
| env | `NEXT_PUBLIC_{API_URL, BASE_PATH, CHATWOOT_BASE_URL, CHATWOOT_WEBSITE_TOKEN, GOFTINO_KEY, RECAPTCHA_SITE_KEY, SENTRY_DSN, STORAGE_URL, SUPPORT_TIMEOUT}` · `RECAPTCHA_SECRET_KEY` |
| `public/` | ۳۲MB |
| تست فرانت | **صفر** |
| پروداکشن | روی `872cc8e`؛ master **۳۲ کامیت** جلوتر |

---

## ۳. معماری هدف

```
apps/shaback/                         فاز A: همان درخت frontend/ + اصلاح alias و نسخه‌ها
  app/(auth) (eitaa) (landing) (protected) api/
  lib/adapters/*                      فاز B: تنها جای اتصال پکیج‌ها به backend
packages/api/shaback/                 B0: openapi.json + generated
packages/core/metronic-sync/          B1
packages/features/app-shell/          B2: layouts/demo1 (شبک) + … · contract · slots
packages/features/<name>/             B3+: کاتالوگ PACKAGES.md
```

---

## ۴. مرجع کپی

| برای | کپی از | نه از |
|---|---|---|
| i18n provider | `apps/etebar/providers/i18n-provider.tsx` (init sync در module scope) | `mizban`/`bazaar` — init داخل `useEffect` است، برخلاف ادعای `MIGRATE_EXISTING.md` §۷ |
| providers ریشه | `apps/etebar/app/providers.tsx` (SettingsProvider/ThemeProvider از `@atlas/ui`) | — |
| `next.config.ts` · `tsconfig.json` · بلاک compose | `apps/mizban/*` (بدون بخش‌های Prisma) | `apps/kalapix` |
| `app/api/health/route.ts` | `apps/etebar/app/api/health/route.ts` | — |
| کلیدهای `atlasUi.*` در `fa.json`/`en.json` | `apps/etebar/i18n/messages/*.json` | — |

---

## ۵. تله‌های این مهاجرت

| # | تله | اقدام | فاز |
|---|---|---|---|
| T1 | CORS backend فقط `:3000` + یک `FRONTEND_URL` را قبول می‌کند (`backend/app/main.py`) | در `.env` شبک برای dev: `FRONTEND_URL=http://localhost:3015` | A1 |
| T2 | `NEXT_PUBLIC_API_URL` در **مرورگر** استفاده می‌شود؛ `host.docker.internal` از مرورگر کار نمی‌کند | مقدار = آدرسی که مرورگر می‌بیند (`http://localhost:8000` یا IP شبکه) | A1 |
| T3 | `@/*` در شبک دو مسیر دارد (`./*` و `./app/components/*`)؛ **۱۱۳** import `@/partials/*` و **۲** `@/layouts/*` روی fallback سوارند | بازنویسی به `@/app/components/partials/*` و `@/app/components/layouts/*`؛ `paths` تک‌مسیره | A1 |
| T4 | i18next `25`/react-i18next `15` در برابر `26`/`17` اطلس → `@atlas/ui` Context را نمی‌بیند؛ init شبک فقط سمت کلاینت است | هم‌نسخه + الگوی etebar | A1 |
| T5 | zod `3` در برابر `4` (۱۰ فایل) | ارتقا + typecheck | A1 |
| T6 | JWT در localStorage + کپی در کوکی httpOnly فقط برای `proxy.ts` | در A دست نزن (D10)؛ سخت‌سازی H1 در ROADMAP | — |
| T7 | کد مرده: `lib/db.ts` (باقی‌ماندهٔ Prisma دمو)، `types/next-auth.d.ts`، ~۳۵ فایل partials بی‌مصرف (تخمین)، deps بی‌import (`next-i18next`، `@faker-js/faker`، `react-wrap-balancer`، `react-aspect-ratio`، …) | ممیزی `knip` در A0؛ حذف در A1 **فقط** طبق فهرست A0 | A0/A1 |
| T8 | دو کتابخانهٔ toast: `react-hot-toast` هنوز در ۱ فایل | یکی‌سازی روی `sonner` | A2 |
| T9 | Sentry فقط در شبک (`@sentry/nextjs`، ۳ فایل config) | سؤال A1 | A1 |
| T10 | اسکریپت بیرونی: Eitaa SDK `developer.eitaa.com/eitaa-web-app.js`، Chatwoot، Goftino، reCAPTCHA گوگل | فهرست در `next.config` headers/CSP؛ تست روی دستگاه واقعی ایتا | A3 |
| T11 | `PostStatus` در `types/index.ts` lowercase، API UPPERCASE | در A فقط ثبت؛ با D7 ساختاری حل می‌شود | B0 |
| T12 | `docker/prod/Dockerfile` همیشه `prisma generate --config=prisma.config.${PRISMA_APP}.ts` می‌زند؛ شبک Prisma ندارد | مسیر بدون DB در Dockerfile + بازسازی یک اپ دیگر برای اثبات نشکستن | A8 |
| T13 | سلکتور متن فارسی در Playwright شکننده است | `data-testid` در A7 | A7 |
| T14 | پورت dev: **`3015`** — اولین عدد آزاد هم‌زمان در compose dev (3002–3011)، اسکریپت‌های `next dev -p` (3005–3010؛ `vakil-yar` روی 3010) و compose prod (3012–3014، 3016–3018). «آزاد بعدی: 3010» در `CHECKLIST.md` کهنه بود | — | A1 |

---

## ۶. قواعد ثابت هر نشست (در هر پرامپت تکرار شود)

1. **اول سؤال:** بخش «۰» فایل فاز را با `AskUserQuestion` از کاربر بپرس؛ بدون جواب کد نزن.
2. روی `main` کار کن؛ branch نساز. هرگز `git add -A`/`git add .`؛ مسیر صریح + `git status` قبل از هر کامیت.
3. فقط مسیرهای «مالکیت» فاز را تغییر بده؛ نیاز خارج از آن → به مالک پیام بده یا به کاربر گزارش کن.
4. کپی کن، ننویس — مرجع هر کارت نام‌برده است. اگر مرجع با هدف نمی‌خواند، بهتر را انتخاب و در گزارش دلیل بیاور.
5. «تمام شد» = شرط قبولیِ قابل‌مشاهدهٔ فاز در **مرورگر**، نه typecheck.
6. عدد صادق: باقی‌مانده را با فهرست گزارش کن (ت۸ [`PITFALLS.md`](../core/playbook/PITFALLS.md)).
7. پایان: یک کامیت `<type>(shaback): <phase> — <عنوان>` + به‌روزرسانی ردیف همان فاز در `ROADMAP.md` با هش.
8. نشانهٔ هشدار: بیش از ~۲۰۰ پیام روی کارت اول = کار را بشکن یا مدل را عوض کن.

---

## ۷. دستورهای پرکاربرد

```bash
# backend شبک (مخزن جدا) — برای dev همهٔ فازها
cd /home/saeed/projects/shaback && docker compose up -d postgres redis minio minio-init backend celery-worker-publish celery-worker-stats celery-beat   # API :8000

# اپ در اطلس
pnpm install                                                    # روی هاست
docker compose -f docker-compose.dev.yml up -d shaback
curl -s -o /dev/null -w '%{http_code}' localhost:3015/api/health  # 200

# مرجع مقایسه (فرانت قدیم روی همان backend)
cd /home/saeed/projects/shaback && docker compose up -d frontend   # :3000
```

---

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۶/۲۲
