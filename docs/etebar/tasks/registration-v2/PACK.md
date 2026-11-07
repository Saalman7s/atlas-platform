# اعتبار / registration-v2 — ثبت‌نام و ورود بازطراحی‌شده

spec: `docs/etebar/features/IDENTITY_VERIFICATION.md` §۷.۲–۷.۴ · §۷.۶ · §۷.۷
نقشه: `docs/etebar/tasks/IMPLEMENTATION_MAP.md` · قواعد مخزن: `AGENTS.md` ریشه · قواعد UI: `docs/core/AGENT_TEMPLATE.md`
worktree: `/home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7` — شاخه `etebar/etb-m7`. `git -C` به جای دیگر **نه**.
پیشوند کامیت: `feat(etebar):` مگر کارت چیز دیگری بگوید.

> ⚠️ انحراف آگاهانه از `IMPLEMENTATION_MANAGEMENT.md` §۴-۰ قاعدهٔ دوم: کارت‌ها به **فارسی** و در
> `NN-*.md` (نه `cards/NN.md`) نوشته شده‌اند — خواستهٔ صریح درخواست‌دهنده. هزینهٔ توکنی‌اش (~۱٫۵×)
> پذیرفته شده است.

---

## مبنای کار — تصمیم‌های سعید (۱۴۰۵/۰۸/۰۹)

این‌ها **قطعی** هستند. هیچ کارتی عوضشان نمی‌کند، و «بهتر از کارت ساختن» به این بندها کار ندارد:

1. **فرم ثبت‌نام = فقط سه فیلد** کد ملی + تاریخ تولد + موبایل (+ رضایت + رمز عبور در مرحلهٔ ۳).
   نام/نام‌خانوادگی از ثبت احوال می‌آید، پرسیده **نمی‌شود**. انتخاب «رسمی/قراردادی/ارکان ثالث» و کد پرسنلی
   از مسیر عضو **حذف** می‌شود (ابزار مدیر برای ثبت نوع استخدام سر جایش می‌ماند).
2. **یک فرم برای همه** — شاغل و بازنشستهٔ در فهرست. جستجو فقط با کد ملی در `Personnel` (`deletedAt: null`).
   نبود ⇒ «شما در فهرست پرسنل سامانه نیستید — با مدیریت تماس بگیرید.» مسیر خودثبت‌نامی بازنشسته حذف/ادغام.
3. **ثبت‌نام خارج از فهرست** = تنظیم تازه، پیش‌فرض **غیرفعال**. فعال که شد دو حالت: بی‌تأیید / با تأیید مدیر.
4. **نام:** `registryFirstName/LastName/FatherName` = پاسخ **خام** زحل بی هیچ نرمال‌سازی؛
   `firstName/lastName/fatherName` = `normalizePersianText` همان. `NAME_MISMATCH` دیگر مانع ثبت‌نام نیست.
5. **احراز هویت در ثبت‌نام همیشه `enforce`** — `identity_mode_registration` برای ثبت‌نام بی‌اثر می‌شود.
   شاهکار (مالکیت موبایل) + ثبت احوال (کد ملی + تاریخ تولد) هر دو لازم.
6. **ورود:** رمز عبور اول. اگر کاربر رمز دارد ⇒ هیچ پیامکی نرود. رمز ندارد یا فراموش کرده ⇒ «فراموشی رمز»
   با OTP. ورود با OTP حذف می‌شود. OTP فقط در `password/forgot/*` و در ثبت‌نام می‌ماند.

---

## قرارداد مشترک کارت‌ها (رشته‌های دقیق — حدس نزنید)

کلیدهای تازهٔ `SystemSetting`، گروه `registration` (کارت ۰۳ آن‌ها را به `DEFAULT_SYSTEM_SETTINGS` اضافه
می‌کند، کارت ۰۶ می‌خواندشان — هر دو **عیناً** همین رشته‌ها):

| key | پیش‌فرض | type | معنی |
|---|---|---|---|
| `registration.allowOffRoster` | `false` | boolean | ثبت‌نام افراد خارج از فهرست پرسنل |
| `registration.offRosterApproval` | `ADMIN` | select `NONE`\|`ADMIN` | بی‌تأیید / با تأیید مدیر |

کدهای خطای تازهٔ API (UI و تست به همین رشته‌ها تکیه می‌کنند):

| کد | HTTP | معنی |
|---|---|---|
| `NOT_IN_ROSTER` | 404 | کد ملی در `Personnel` نیست و ثبت‌نام خارج از فهرست غیرفعال است |
| `OFF_ROSTER_DISABLED` | 403 | مسیر خارج از فهرست صدا زده شد ولی تنظیم خاموش است |
| `PENDING_APPROVAL` | 423 | حساب ساخته شده ولی منتظر تأیید مدیر است (گیت ورود) |

فیلدهای تازهٔ `Personnel` (کارت ۰۱ می‌سازد، ۰۶ و ۰۷ مصرف می‌کنند):
`registrationApprovalStatus` (enum `RegistrationApprovalStatus`: `NONE`/`PENDING`/`APPROVED`/`REJECTED`،
پیش‌فرض `NONE`) · `registrationRequestedAt` · `registrationReviewedAt` · `registrationReviewedById` ·
`registrationReviewNote` · `selfRegisteredOffRoster` (`Boolean @default(false)`).

---

## محیط اجرا و تست

همه‌چیز روی **هاست**، از ریشهٔ همین worktree. هیچ کارتی `prisma generate` را داخل کانتینر نمی‌زند.

```bash
cd /home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7
atlas-dc up -d db redis minio          # Postgres: localhost:15432 · کانتینر atlas-postgres-dev
PORT=4100 ETEBAR_KYC_PROVIDER=mock pnpm dev:etebar
```

- **`ETEBAR_KYC_PROVIDER=mock` در هر تست پذیرش الزامی است.** زحل واقعی هرگز. رفتار mock:
  `packages/core/kyc/src/providers/mock/mock-provider.ts` + `scenarios.ts`؛ کد ملی معتبر خارج از جدول
  سناریو ⇒ شاهکار `MATCHED` و ثبت احوال `MATCHED` با نام رکورد dev (`lib/identity/provider.ts:17-25`
  تابع `resolvePerson` را به `db.personnel` وصل کرده). کد ملی خارج از `Personnel` ⇒ نام «کاربر آزمایشی».
- پورت ۴۱۰۰ آزاد است (`grep -n '4100\|15432' docker-compose.dev.yml` ⇒ صفر تطابق).
- تست واحد: `pnpm --filter @atlas/etebar test` (vitest، `apps/etebar/vitest.config.ts`، الان ۱۹ فایل `.spec.ts`).
- typecheck: `pnpm --filter @atlas/etebar typecheck`.
- SQL در تست پذیرش:
  `docker exec atlas-postgres-dev psql -U atlas -d etebar_db -Atc "<query>"` (همان چیزی که
  `apps/etebar/scripts/e2e-phase-a/lib.mjs:6-10` می‌زند).
- فیکسچرها: پرسوناهای مصنوعی `apps/etebar/scripts/e2e-phase-a/setup.mjs:10-16` —
  **B** = کد ملی `nationalCode('990000002')`، موبایل `09990000002`، تولد `1370/02/20`، بی سهم قبلی؛
  **K** = کد ملی `0010000011` = سناریوی mock «شاهکار NOT_MATCHED». مدیر: `saeed@aatilis.ir` / `123456`.
  هر کارت فیکسچرش را با همین کلید نام می‌برد، نه با توصیف.
- production دست نمی‌خورد. هیچ کارتی `docker-compose.prod.yml` یا `.env.production` را لمس نمی‌کند.

## قواعد عرضیِ غیرقابل‌مذاکره

- **Prisma ۷:** اسکیمای کانونیک `packages/core/database/prisma/etebar/schema.prisma` + کپی اپ
  `apps/etebar/prisma/schema.prisma` هر دو. فایل migration دستی/`--create-only`، **افزایشی** (`ADD COLUMN`
  با `DEFAULT`، `CREATE TYPE`) — هیچ `DROP COLUMN`، هیچ تغییر نوع، چون روی production اجرا خواهد شد.
  `datasource` بی `url` می‌ماند؛ هر دستور با `--config prisma.config.etebar.ts` نه `--schema`.
- **`@atlas/auth` مشترک است.** `packages/core/auth/lib/auth.ts` provider ی `otp` را به
  `apps/vakil-yar/app/login/page.tsx:102` هم می‌دهد ⇒ **هیچ کارتی provider ی `otp` را از آن پکیج حذف
  نمی‌کند.** بستن ورود با OTP فقط سمت اعتبار انجام می‌شود (کارت ۰۵).
- **گیت مهلت ثبت‌نام می‌ماند.** هر مسیر ثبت‌نامِ تازه یا تغییریافته باید `isRegistrationClosed` را
  در زودترین نقطه صدا بزند (`lib/settings/enrollment-deadline.ts:43`)، مثل
  `app/api/auth/personnel/verify/route.ts:28-31`.
- **Metronic / RTL / جلالی:** کپی از الگوی موجود، `ps-`/`me-` نه `pl-`/`mr-`، تاریخ از
  `@atlas/persian-date`، رنگ از توکن. هیچ تاریخ تقویمی از `toISOString()` نمی‌گذرد.
- `Button` ی `success`/`warning` وجود ندارد — `secondary`/`outline`. `Badge` دارد.

---

## جدول مالکیت و وضعیت

موج = ترتیب اجرا. **کارت‌های یک موج هم‌زمان واگذار می‌شوند و مسیرهایشان هم‌پوشانی ندارد.**
فایل مشترک بین دو موج مختلف مجاز است (پشت‌سرهم)، بین دو کارت یک موج نه.

| # | موج | مسیرهای مالکیتی | agent | اندازه | وضعیت | کامیت |
|---|---|---|---|---|---|---|
| [۰۰](./00-audit-roster-vs-employment-type.md) | ۱ | `docs/etebar/tasks/registration-v2/00-AUDIT-RESULT.md` | impl-verify | کوچک | ✅ | `655ff67a` |
| [۰۱](./01-schema-registration-approval.md) | ۱ | `packages/core/database/prisma/etebar/{schema.prisma,migrations/**}` · `apps/etebar/prisma/schema.prisma` | impl-build | کوچک | ✅ | `8f3bfd88` |
| [۰۲](./02-api-single-registration.md) | ۲ | `apps/etebar/lib/validations/personnel-auth.ts` · `apps/etebar/app/api/auth/personnel/{verify,send-otp,register}/route.ts` · `apps/etebar/lib/identity/settings.ts` · `apps/etebar/lib/utils/personnel-name-match.ts` | impl-build | متوسط-بزرگ | ✅ | `8942d5b5` |
| [۰۳](./03-settings-off-roster.md) | ۲ | `apps/etebar/lib/constants/settings.ts` · `apps/etebar/app/dashboard/settings/_components/{registration-settings-form.tsx,settings-tabs.tsx,identity-settings-form.tsx}` | impl-feature | کوچک-متوسط | ✅ | `550f7657` |
| [۰۴](./04-ui-single-registration.md) | ۳ | `apps/etebar/app/(auth)/register/personnel/**` | impl-feature | متوسط | ✅ | `6837c977` |
| [۰۵](./05-login-password-first.md) | ۳ | `apps/etebar/app/(auth)/login/page.tsx` · `apps/etebar/app/(auth)/reset-password/page.tsx` · `apps/etebar/app/api/auth/{identify,login-otp}/**` · `apps/etebar/lib/auth.ts` | impl-build | متوسط | ✅ | `a1191bab` `a975ca92` |
| [۰۶](./06-off-roster-registration.md) | ۴ | `apps/etebar/lib/settings/off-roster-registration.{ts,spec.ts}` · `apps/etebar/lib/personnel/attendance.{ts,spec.ts}` · `apps/etebar/app/api/auth/personnel/{verify,register}/route.ts` · `apps/etebar/i18n/messages/{fa,en}.json` | impl-build | متوسط-بزرگ | ✅ | `133fc3ba` |
| [۰۷](./07-admin-approval-queue.md) | ۵ | `apps/etebar/app/dashboard/personnel/registration-approvals/**` · `apps/etebar/app/api/personnel/registration-approvals/**` | impl-feature | متوسط | ✅ | `92065678` |
| [۰۸](./08-cleanup-dead-routes.md) | ۵ | `apps/etebar/app/api/auth/personnel/retired/**` · `apps/etebar/app/api/auth/register/route.ts` · `apps/etebar/app/(auth)/register/actions.ts` · `apps/etebar/lib/validations/auth.ts` | impl-chore | کوچک | ✅ | `44785003` |
| [۰۹](./09-tests-and-e2e.md) | ۶ | `apps/etebar/scripts/e2e-phase-a/**` (فقط `setup`/`flow`/`run14`/`deadline`/`README` + `offroster.mjs` تازه) | impl-feature | متوسط | ✅ | `94867f8b` |
| [۱۰](./10-docs.md) | ۶ | `docs/etebar/features/{IDENTITY_VERIFICATION,PERSONNEL_SIGNUP}.md` · `docs/etebar/tasks/IMPLEMENTATION_MAP.md` · `docs/etebar/ROADMAP.md` | impl-feature | کوچک-متوسط | ✅ | `ba841d89` |

### وابستگی‌ها

```
۰۰ ──┐                      (ممیزی؛ هیچ کارتی منتظرش نیست، ولی اگر «بماند»ی پیدا کرد به ۰۲/۰۴ خبر بده)
۰۱ ──┴─> ۰۶ ─> ۰۷ ─> ۰۹
۰۲ ─> ۰۴ ─> ۰۹      ۰۸ ─> ۰۹
۰۳ ─> ۰۶            ۰۵ ─> ۰۹ ─> ۱۰
```

- ۰۶ به `registrationApprovalStatus` (۰۱) و به کلیدهای تنظیمات (۰۳) نیاز دارد.
- ۰۶ منطق ساخت رکورد را از `app/api/auth/personnel/retired/create/route.ts` برمی‌دارد ⇒ **۰۶ قبل از ۰۸**.
- ۰۴ (حذف صفحه‌های `retired/`) و ۰۵ (حذف لینک «بازنشسته هستم» از صفحهٔ ورود) هم‌موج‌اند و باید **هر دو**
  قبل از ۰۹ تمام شوند؛ بین این دو، یک پنجرهٔ کوتاه لینکِ شکسته طبیعی است.
- ۰۹ آخرین کارتی است که می‌تواند بگوید کل جریان کار می‌کند. ۱۰ تا ۰۹ سبز نشده نوشته نمی‌شود.

## پاسخ سعید به دو سؤال باز (۱۴۰۵/۰۸/۰۹، نقل — بر کارت‌های ۰۵/۰۶/۰۷ مقدم است)

1. **رد ثبت‌نام خارج از فهرست:** «رکورد بماند، و بعد از رد شدن، امکان ورود نداشته باشه و هر وقت اومد بگه ثبت نام شما به این دلیل رد شده، تا پیگیری کنه و هروقت مدیر تاییدش کرد پیامک بره براش. چون تا هنگامی که در انتظار تایید مدیر هست، که نوشته در انتظار مدیر، هر وقت هم رد شد، می نویسه رد شده، به نظر یک پیام هم براش بره که ثبت نام شما تایید نشد، برای اطلاعات بیشتر به پیشخوان سامانه تعاونی گاز مراجعه نمایید.»
   ⇒ `PENDING`: ورود بسته، پیام «در انتظار تأیید مدیر». `REJECTED`: رکورد **soft-delete نمی‌شود**، ورود بسته، پیام «ثبت‌نام شما به این دلیل رد شده: <یادداشت مدیر>». مدیر می‌تواند بعداً **تأیید** کند (REJECTED ⇒ APPROVED هم مجاز). **دو پیامک**: پس از رد («ثبت نام شما تایید نشد، برای اطلاعات بیشتر به پیشخوان سامانه تعاونی گاز مراجعه نمایید» — نام تعاونی از `getTenantName`) و پس از تأیید. الگوی کد: پیامک‌های سهم (`89661341`، شناسه‌ی قالب از env، خالی ⇒ یک خط لاگ). شناسه‌ی دو قالب تازه را سعید باید بدهد ⇒ envهای `ETEBAR_SMS_REGISTRATION_REJECTED_TEMPLATE_ID` / `ETEBAR_SMS_REGISTRATION_APPROVED_TEMPLATE_ID` (نام پیشنهادی مدیر).
   ⚠️ تناقض کوچک برای جانشین: پیامک «به پیشخوان مراجعه کنید» ولی ورود بسته است — یعنی پیام رد **در صفحه‌ی ورود** (پس از وارد کردن موبایل/رمز) نشان داده می‌شود. اگر سعید منظور دیگری داشت، بپرس.
2. **ورود ایمیلی:** «نه، فقط موبایل» ⇒ کارت ۰۵ همان‌طور بماند؛ مدیر بی‌موبایل را SUPER_ADMIN اصلاح می‌کند.
