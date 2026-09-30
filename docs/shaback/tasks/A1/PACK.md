# PACK — shaback / فاز A1: اسکلت `apps/shaback`

> spec: [`phases/A1-skeleton.md`](../../phases/A1-skeleton.md) — **منبع این pack، ولی §۰ آن جواب گرفت و §۲ کارت ۹‌اش حذف شد؛ دلیل زیر.**
> تحویل فاز قبل: [`tasks/A0/HANDOFF.md`](../A0/HANDOFF.md) · ممیزی‌ها: [`audit/A0-*.md`](../../audit/)
> وضعیت **فاز** فقط در [`ROADMAP.md`](../../ROADMAP.md) (ردیف A1 را مدیر در پایان فاز می‌زند). وضعیت **کارت** فقط در جدول مالکیت همین فایل.
> نوشتهٔ نشست **`SHB-M6`**، ۱۴۰۵/۰۷/۰۹.
> **تحویل:** `SHB-M6` در ۲۳٪ context تحویل داد → [`HANDOFF.md`](./HANDOFF.md). کارت‌های ۱، ۲، ۳، ۴ و ۶ بسته و مستقل بازبینی‌شده‌اند. باقی: ۵، ۷، ۸ — و اپ هنوز **یک بار هم typecheck و build نشده**.
> **این اولین فاز شبک است که کد می‌نویسد.** A0 فقط سند تولید کرد.

## 🔴 `BASELINE = dcbf78c` — و درخت آن همین‌جا سنجیده شد

`SHB-M6` خودش `git archive dcbf78c frontend` را اجرا کرد و شمرد. این اعداد **اندازه‌گیری‌شده‌اند، نه انتظار** — کارت‌ها به همین‌ها assert می‌کنند:

| مرحله | فایل | `page.tsx` |
|---|---|---|
| درخت خام baseline | ۲۰۰۲ | **۱۰۵** |
| پس از حذف ۸ فایل کارت ۱ | ۱۹۹۴ | ۱۰۵ |
| پس از حذف ۱۶۰ فایل مردهٔ کارت ۲ | ۱۸۳۴ | ۱۰۵ |

**۱۰۵ است، هیچ‌وقت ۱۰۸** (`git ls-tree | grep page.tsx` فایل‌های `*-page.tsx` را هم می‌گیرد).
هر ۱۶۰ مسیر فهرست کد مرده در درخت baseline **وجود دارند** (`missing: 0`) و **هیچ‌کدام `page.tsx` نیست** — یعنی حذفشان هیچ مسیری را نمی‌برد.

## ✅ چهار سؤال §۰ جواب گرفتند — سعید، ۱۴۰۵/۰۷/۰۹

| سؤال | جواب | نتیجه |
|---|---|---|
| ۱. Sentry | **همان‌طور نگه دار** | سه فایل `sentry.*.config.ts` منتقل می‌شوند؛ `next.config.ts` با `withSentryConfig` پیچیده می‌شود (کارت ۳). ⚠️ `@sentry/cli` یک `allowBuilds` لازم دارد — کارت ۳. |
| ۲. زبان‌های stub `ar/de/es/ch` | **در فاز A حفظ کن** | هر پنج زبان در `resources` می‌مانند. ردیف H3 نقشهٔ راه باز می‌ماند. |
| ۳. فهرست حذف کد مرده | **بله — هر ۱۶۰ فایل + ۳۳ dependency، و ۴ تای unlisted اضافه شود** | کارت ۲. «مشکوک»ها دست نمی‌خورند. |
| ۴. `NEXT_PUBLIC_API_URL` در dev | **`http://localhost:8000`** | کارت ۶. نایتلی پایین‌تر. |

### نایتلی — چیزی که سعید داد و A1 مصرفش نمی‌کند، ولی A3–A6 می‌کنند

روی cloud server یک reverse proxy روی WireGuard به این لپ‌تاپ (`10.0.0.2`) هست، برای تست از داخل **ایتا و برنامک**:

| دامنه | مقصد |
|---|---|
| `nightly.shaback.ir` | `http://10.0.0.2:3015` ✅ |
| `api.nightly.shaback.ir` | `http://10.0.0.2:8000` |
| `storage.nightly.shaback.ir` | `http://10.0.0.2:9500` |

✅ **حل شد — سعید، ۱۴۰۵/۰۷/۰۹.** ردیف `nightly.shaback.ir` از `10.0.0.2:3000` (فرانت قدیم شبک) به **`10.0.0.2:3015`** یعنی `apps/shaback` منتقل شد. این تغییر بیرون این مخزن بود (aapanel روی cloud server) و A1 مصرفش نمی‌کند، ولی A3 تا A6 که جریان mini-app را بازتولید می‌کنند به آن نیاز داشتند و حالا دارندش. **دوباره کشفش نکنید و به سعید یادآوری نکنید — بسته است.** تنها قید باقی‌مانده: سرویس `shaback` باید بالا باشد (`docker compose -f docker-compose.dev.yml up -d shaback`) وگرنه دامنه به یک پورت خاموش می‌خورد.

## ✅ پیش‌نیاز backend انجام شد — دست نزنید

شرط پذیرش «درخواست به `:8000` بدون خطای CORS» بدون تغییر در مخزن شبک **برآورده نمی‌شد**. `backend/app/main.py:138-156` فهرست را هاردکد می‌سازد (`localhost:3000`، `127.0.0.1:3000`، `nightly.shaback.ir`، `api.nightly.shaback.ir`) به‌علاوهٔ `FRONTEND_URL`. مقدار قبلی `FRONTEND_URL` خودش `https://nightly.shaback.ir` بود — یعنی از قبل در فهرست و بی‌اثر.

**با انتخاب صریح سعید (۱۴۰۵/۰۷/۰۹) `FRONTEND_URL` در `/home/saeed/projects/shaback/.env` خط ۱۱۵ به `http://localhost:3015` رفت و کانتینر recreate شد.** این کار را **مدیر خودش** کرد، نه یک کارت: اجازه‌اش از «سعید در چت گفت» می‌آید و به هیچ زیرعاملی نمی‌رسد (پروتکل §۱).

```
access-control-allow-origin: http://localhost:3015      ← سنجیده شد، ۲۰۰
access-control-allow-origin: https://nightly.shaback.ir ← همچنان ۲۰۰ (هاردکد)
```

⚠️ **`docker restart` کافی نبود** — env در زمان **create** بار می‌شود. لازم بود `docker compose up -d --force-recreate --no-deps backend`. اگر لازم شد دوباره، همین.
⚠️ **هزینه‌اش:** هر جای backend که از `FRONTEND_URL` **لینک** می‌سازد حالا `localhost:3015` می‌دهد. سعید با علم به این انتخاب کرد. مقدار قبلی در کامنت بالای همان خط `.env` نوشته شده تا برگرداندنش یک خط باشد.

🔴 **و یک تعامل تازه که از اصلاح نایتلی سعید (بالا) درمی‌آید — کشف‌نشده بماند خطاست.** حالا که `FRONTEND_URL = http://localhost:3015` است و `nightly.shaback.ir` هم به `:3015` می‌رود، هر لینکی که backend می‌سازد `localhost:3015` می‌دهد — که **از داخل ایتا/برنامک روی موبایل باز نمی‌شود**، چون `localhost` آنجا خودِ گوشی است. برای تست A1 روی خود لپ‌تاپ بی‌اشکال است؛ برای تست mini-app در A3–A6 باید `FRONTEND_URL` به `https://nightly.shaback.ir` برگردد (مقدار قبلی در کامنت بالای همان خط `.env` هست). **این تصمیم سعید است، نه کار یک کارت** — A1 مصرفش نمی‌کند، پس الان دست نزنید.

## سه قاعده که در پرامپت واگذاری هر کارت تکرار می‌شود

1. **هرگز `git add -A` یا `git add .`.** مسیر صریح، `git status` قبل از هر کامیت، کامیت روی **`main`** — checkout مشترک است، برنچ نزنید. ریشهٔ مخزن پوشه‌های untracked مال نشست‌های دیگر دارد.
2. **در `/home/saeed/projects/shaback` هیچ فایلی نوشته نمی‌شود.** فقط `git` read-only (`log`، `show`، `archive`، `diff`). `git checkout` / `git stash` ممنوع. تنها استثنای این فاز بالا انجام شد و بسته است.
3. **تدریجی کامیت کنید** — اسکلت اول، بعد هر چند واحد کار. یک rate limit در A0 چهار کارگر را وسط کار کشت و سه‌تاشان روی دیسک هیچ نداشتند.

## مرجع کپی و دفتر پختگی

`ledger.sh best`: **`i18n` → خود شبک، L3** (تنها ردیف i18n کل دفتر؛ گارد `scripts/i18n-guard.mjs` تست پذیرش تکرارپذیر است). یعنی کارت ۵ **مکانیزم init** را از etebar می‌گیرد ولی `resources`/`detection`/گارد شبک **مرجع پلتفرم‌اند و حفظ می‌شوند** — این یک ارتقا نیست، یک هم‌راستاسازی است.
`app-skeleton` و `docker-compose` در دفتر **`unknown`**‌اند (خانهٔ خالی، برای retro). مرجع کپی از خود فاز می‌آید: **کانفیگ‌ها از `apps/mizban`، نسخه‌های dependency از `apps/etebar`**.

## محیط اجرا

- **nexus شرط هر `pnpm` است** — `docker start nexus` قبل از هر اجرا، وگرنه بی‌صدا استال می‌شود.
- `pnpm install` باید **۴۹** workspace project ببیند (سنجیده در کارت ۳: ۱۰ اپ + ۲۴ `packages/core` + ۷ `packages/aatilis` + ۴ `packages/ai-print` + ۳ `services` + ریشه). **عدد «۲۸» که این بند اولش داشت غلط بود** — از «۲۷ پروژه» در `AGENTS.md` آمده بود که خودش کهنه شده بود؛ هر دو در همین فاز تصحیح شدند. اگر عدد خیلی کمتر بود، `pnpm-workspace.yaml`/`pnpm-lock.yaml` کلابر شده — `git diff` همان دو تا، نه شکار باگ dependency.
- **پورت ۳۰۱۵ آزاد است** (سنجیده). `:3000`, `:8000`, `:9500` در اختیار استک خود شبک‌اند (`shaback_web`, `shaback_api`, `shaback_minio`) و **بالا می‌مانند** — parity به هر دو طرف نیاز دارد.
- **لپ‌تاپ:** فقط `docker compose -f docker-compose.dev.yml up -d shaback`. `bazaar` دست‌نخورده. `kalapix` از ۱۴۰۵/۰۷/۰۸ دیگر always-on نیست — به‌هرحال دست نزنید.

## جدول مالکیت

| کارت | مسیرها (انحصاری) | agent | موج | وضعیت | کامیت |
|---|---|---|---|---|---|
| [۱](./cards/01.md) | `apps/shaback/**` | `impl-build` | ۱ | ✅ | `45d0defe` |
| [۲](./cards/02.md) | `apps/shaback/**` | `impl-build` | ۲ | ✅ | `84262b5f`+`79040982` |
| [۳](./cards/03.md) | `apps/shaback/{package.json,tsconfig.json,next.config.ts,postcss.config.mjs,eslint.config.js}` · ریشه: `pnpm-workspace.yaml`، `pnpm-lock.yaml` | `impl-build` | ۳ | ✅ | `c55a4f85`+`7e238f01` |
| [۴](./cards/04.md) | `apps/shaback/**` (sed سراسری) · `apps/shaback/app/api/health/route.ts` | `impl-chore` | ۴ | ✅ | `122fb3de`+`9078ecfe` |
| [۶](./cards/06.md) | `docker-compose.dev.yml` (بلاک `shaback`) · `package.json` ریشه (دو خط) · `.claude/launch.json` | `impl-build` | ۴ | ✅ | `18ab0335` |
| [۵](./cards/05.md) | `apps/shaback/providers/i18n-provider.tsx` · `apps/shaback/i18n/**` | `impl-build` | ۵ | ✅ | `78c4f177` |
| [۷](./cards/07.md) | `apps/shaback/**` | `impl-build` | ۶ | ✅ | `452c7f7c` |
| [۸](./cards/08.md) | — (بازبین، ادیت نمی‌کند) | `impl-verify` | ۷ | ⬜ | |

**چرا این فاز تقریباً سریالی است:** تقریباً همهٔ کارت‌ها `apps/shaback/**` را لمس می‌کنند، و هم‌پوشانی مسیر یعنی در واقع یک کارت‌اند (پروتکل §۳). تنها کارت واقعاً موازی **۶** است (compose/launch/ریشه — هیچ اشتراکی با `apps/shaback` ندارد) که با کارت ۴ هم‌زمان می‌رود.

## 🟢 خروجی واقعی کارت ۷ — سقوط `zod 4` سنجیده شد و کوچک بود

**این بخش چیزی است که A3 تا A6 مصرف می‌کنند.** اپ برای اولین بار typecheck و build شد:

```
pnpm --filter @atlas/shaback typecheck  → exit 0، صفر خطا   (مدیر مستقل دوباره اجرا کرد)
pnpm --filter @atlas/shaback build      → exit 0، ۱۰۸ route
```

**۱۰۸ کمبود نیست، مازاد است:** ۱۰۵ تا `page.tsx` (بدون تغییر از baseline) + `/api/health` + `/api/session` + `/_not-found`. هیچ صفحه‌ای گم نشد و هیچ `page.tsx` حذف نشد (کامیت صفر deletion دارد).

**سه شکل مجزای API که `zod 4` عوض کرد — و هر سه در حد املا بودند، نه منطق:**

| # | شکل | کجا | تعداد |
|---|---|---|---|
| ۱ | `zodResolver` ورودی/خروجی از هم جدا شدند: `z.coerce.number()` ورودی‌اش `unknown` است و خروجی‌اش `number`، پس `useForm` سه‌جنریکه می‌شود (`useForm<Input, any, Output>`) | `admin/plans/content.tsx` | ۶ خطا |
| ۲ | `z.enum(..., { required_error })` → `{ error }` — همان پیام، همان رفتار | `workspace/create`، `workspace/[workspaceId]/edit` | ۲ خطا |
| ۳ | Sentry: `hideSourceMaps` از `SentryBuildOptions` حذف شد → `sourcemaps.deleteSourcemapsAfterUpload` | `next.config.ts` | ۱ خطا |

🔴 **شکل ۲ را با شکل ۱ اشتباه نگیرید.** پرامپت واگذاری مدیر هر ۸ خطای غیر-Sentry را «یک علت» فرض کرده بود؛ کارگر تصحیحش کرد و درست تصحیح کرد. وقتی A3–A6 فرم جدید می‌نویسند، **هر دو** الگو را لازم دارند.

⚠️ **پیامد مرتبهٔ دومی که در هیچ کارتی پیش‌بینی نشده بود:** به‌محض اینکه `useForm<PlanFormInput, any, PlanFormValues>` شد، `field.value` هر ۱۰ فیلد عددی نوع `unknown` گرفت (چون ورودی `z.coerce.number()` همین است) و `<Input>` شادسی‌ان ردش کرد. با `value={field.value as number}` در همان ۱۰ نقطهٔ render حل شد — **فقط annotation نمایش، نه تغییر جریان داده**؛ مقدار runtime قبل و بعد همان عدد (از `defaultValues`/`reset()`) یا رشتهٔ تایپ‌شدهٔ کاربر است. کامیت **صفر** `as any` دارد. هر فرم تازه‌ای با `z.coerce.number()` همین دنباله را خواهد داشت.

**«خطایی که تصمیم منطقی می‌خواست و دست‌نخورده ماند» → هیچ.** صریح. کل سقوط `zod 4` در این اپ ۹ خطای اولیه + ۹ خطای ثانویهٔ هم‌خانواده بود و همه املایی.

ℹ️ Sentry: هیچ اپ دیگری در مونوریپو Sentry ندارد، پس مرجع کپی محلی وجود نداشت؛ کارگر از `.d.ts` خود `@sentry/nextjs@10.50.0` درآورد. `deleteSourcemapsAfterUpload: true` اتفاقاً پیش‌فرض همان گزینه هم هست ولی صریح نوشته شد تا نیت به یک پیش‌فرض نانوشته وابسته نباشد. تصمیم §۰ سعید («Sentry همان‌طور بماند») رعایت شد.

## آنچه A2 از این فاز ارث می‌برد — دوباره نسنجید

- **جدول ۷۹ ردیفی `A0-ui-classes.md` بعد از کارت ۲ روی ۳۹ ردیف می‌نشیند.** ۴۲ مورد از ۱۶۰ فایل مرده زیر `components/ui/` بودند. یعنی دامنهٔ A2 تقریباً نصف شد. **جدول A0 غلط نشد — کوچک شد.**
- تصمیم RTL هستهٔ `packages/core/ui` (A0 کارت ۲: core با vendor بایت‌به‌بایت یکی، شبک عمداً واگرا، دامنه ۵ از ۵۹) همچنان **تصمیم پلتفرمی A2** است، نه باگ.
- ✅ **`RECONCILE.md` §۵-۲ بسته شد** (کارت ۵، `78c4f177`؛ مدیر مستقل بازبینی کرد). یک نسخه: `i18next@26.2.0` برای `apps/shaback`، `apps/etebar` و `packages/core/ui` هر سه. یک instance: init حالا sync و بی‌قید در module scope است (گارد `typeof window !== 'undefined'` برداشته شد)، پس سرور و کلاینت همان singleton را یکسان پر می‌کنند. **A2 دیگر روی این بلاک نیست و لازم نیست از نو بسنجد.**
- 🔴 **ولی یک پیامد که A2/کارت ۸ باید ببیند:** با برداشتن گارد `mounted`/`<ScreenLoader />` (انحراف عمدی و درست کارگر — آن گیت فقط init‌نشدن i18n را می‌پوشاند و روی هر لود یک flash می‌ساخت)، سرور همیشه با `fallbackLng: 'fa'` رندر می‌کند چون detector سمت سرور `undefined` می‌دهد. برای بازدیدکنندهٔ تازه یا کاربر فارسی هیچ mismatch ی نیست؛ برای کاربری که در `localStorage` زبان را روی **`en`** گذاشته، سرور `fa`/rtl و کلاینت `en`/ltr می‌دهد. etebar هم دقیقاً همین شکل را دارد، پس این واگرایی از پلتفرم نیست — ولی شرط پذیرش ۴ کارت ۸ («صفر hydration warning») باید **هر دو حالت** را ببیند، نه فقط لود تازه.
- ⚠️ **`en.json` یک کلید سطح‌اول تکراری `"common"` دارد** (خط ۲ و خط ۵۱۷؛ `fa.json` سالم است). بلوک اول در runtime سایه می‌افتد و از قبل مرده بوده — پیش از A1 وجود داشت و regression این فاز نیست. کارت ۵ عمداً دستش نزد (تصمیم «کدام بلوک برنده است» بیرون دامنهٔ additive-only آن کارت بود). **یک کارت `impl-chore` در A2.**

---

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۷/۰۹ · `SHB-M6`
