## کارت ۰۶ — ثبت‌نام خارج از فهرست + وضعیت «در انتظار تأیید مدیر»

`agent:` impl-build · `commit:` `feat(etebar):`
`paths:`
- `apps/etebar/lib/settings/off-roster-registration.ts` + `…spec.ts` (تازه)
- `apps/etebar/lib/personnel/attendance.spec.ts` (تازه)
- `apps/etebar/app/api/auth/personnel/verify/route.ts`
- `apps/etebar/app/api/auth/personnel/register/route.ts`
- `apps/etebar/lib/personnel/attendance.ts`
- `apps/etebar/i18n/messages/fa.json` · `apps/etebar/i18n/messages/en.json`

`copy:`
- خوانندهٔ تنظیمات: `apps/etebar/lib/settings/enrollment-deadline.ts:80-102` — همان الگوی
  `KEYS` + `DEFAULTS` + یک `findMany` با `key: { in: … }`. **نه** الگوی تک‌کلیدی
  `lib/identity/settings.ts:19-22` (آن یک `findUnique` به ازای هر کلید می‌زند).
- ساخت رکورد `Personnel` بی پیشینه: `apps/etebar/app/api/auth/personnel/retired/create/route.ts:96-112`
  (مسیر `db.personnel.create` با `organizationId` از `db.organization.findFirst`، `status: 'ACTIVE'`)
  به‌علاوهٔ چک‌های یکتایی خط ۳۲-۵۶ (موبایل در `Personnel` و `User`، کد ملی تکراری).
  **کد پرسنلی و نام ورودی کاربر را کپی نکن** — نام از ثبت احوال می‌آید (تصمیم ۱) و کد پرسنلی پرسیده نمی‌شود.

`spec:` `PACK.md` تصمیم ۳ + «قرارداد مشترک» (کلیدها، کدهای خطا، فیلدهای `Personnel`)

> ⚠️ **بزرگ‌ترین کارت این pack و تنها کارتی که از ~۴۰ خط گذشته** (`IMPLEMENTATION_MANAGEMENT.md` §۴-۷).
> عمداً نشکسته شده: گیت ورود `PENDING` بی شاخهٔ ساخت رکورد معنا ندارد و برعکس — یک کارت نیمه، یک
> وضعیت `PENDING` می‌سازد که هیچ‌کس جلویش را نمی‌گیرد. **اگر از ~۸۰ نوبت گذشتی و هنوز روی شاخهٔ
> `verify` هستی، کار را متوقف نکن و spawn تازه نزن — به مدیر `SendMessage` بده** تا گیت ورود و i18n
> را به یک کارت جدا ببرد.

`must:`
- `lib/settings/off-roster-registration.ts`: `getOffRosterSettings()` دو کلید
  `registration.allowOffRoster` و `registration.offRosterApproval` را می‌خواند؛
  `isOffRosterAllowed(settings): boolean` و `offRosterApprovalMode(settings): 'NONE' | 'ADMIN'`
  هر دو **توابع خالص** روی همان `Record<string, string>` باشند، تا تست واحد بی دیتابیس ممکن شود.
  پیش‌فرض‌ها: `'false'` و `'ADMIN'`.
- `verify/route.ts`: جایی که کارت ۰۲ `404 NOT_IN_ROSTER` برمی‌گرداند، حالا:
  - تنظیم خاموش ⇒ همان `404 NOT_IN_ROSTER` با همان پیام (رفتار پیش‌فرض عوض نمی‌شود).
  - تنظیم روشن ⇒ **رکورد ساخته نمی‌شود**، اول `verifyPersonnel({ context: 'REGISTER' })` با کد ملی/
    تاریخ تولد/موبایل ورودی و **بی** `recordFirstName`/`recordLastName` (رکوردی نیست تا با آن تطبیق داد).
    نتیجه ≠ `VERIFIED` ⇒ همان خطای `identityOutcomeMessage`. `VERIFIED` ⇒ رکورد `Personnel` ساخته می‌شود با
    `selfRegisteredOffRoster: true`, `rosterStatus: 'NOT_LISTED'`, `registrationRequestedAt: new Date()`,
    و `registrationApprovalStatus` = حالت `ADMIN` ⇒ `'PENDING'`، حالت `NONE` ⇒ `'NONE'`.
    نام رکورد از ثبت احوال نوشته می‌شود (`verifiedPersonnelData` ی `lib/identity/apply-verification.ts:40`
    با `registry` ی همان چک) — نرمال‌شده در `firstName/lastName`، خام در `registry*`.
  - `personnelId` ی همین رکورد تازه در پاسخ موفق برگردد، تا `send-otp` و `register` بی تغییر کار کنند.
  - گیت `isRegistrationClosed` قبل از همهٔ این‌ها بماند.
- `register/route.ts`: پاسخ موفق، علاوه بر `signInBlocked: 'ABSENT'` ی فعلی، حالت
  `signInBlocked: 'PENDING_APPROVAL'` هم بدهد وقتی `registrationApprovalStatus === 'PENDING'`
  (پس ورود خودکار انجام نمی‌شود). `User` **ساخته می‌شود** — «ثبت‌نام ثبت می‌شود ولی فعال نیست»،
  نه «ثبت‌نام نمی‌شود».
- `lib/personnel/attendance.ts`: `SignInBlock['reason']` به
  `'ABSENT' | 'PENDING_APPROVAL'` گسترش یابد و `getSignInBlock` **قبل از** چک غیبت، `PENDING` را
  با `code: 423` و پیام از `fa.json` رد کند. `select` ی کوئری باید
  `registrationApprovalStatus` را هم بیاورد. تابع `personnelCanSignIn` بی تغییر از آن استفاده می‌کند،
  پس گیت خودبه‌خود در `identify` و `provider` ی `password` هم اعمال می‌شود.
- پیام‌های تازه در `i18n/messages/fa.json` **و** `en.json` (هر دو، با همان ساختار کلید):
  `auth.login.pendingApproval.{title,description}` — متن فارسی: «ثبت‌نام شما ثبت شده و در انتظار تأیید
  مدیریت است. پس از تأیید، امکان ورود فراهم می‌شود.» الگوی موجود: `auth.login.absent.*`
  (`lib/personnel/attendance.ts:21-25` متن را از همین فایل می‌خواند، پس سرور و صفحهٔ ورود یک متن دارند).
- **`i18n/messages/*.json` فقط مال این کارت است** — کارت‌های ۰۴، ۰۵ و ۰۷ کلید تازه اضافه نمی‌کنند.
- هم‌روندی: ساخت رکورد خارج از فهرست در یک `$transaction` با چک یکتایی، و `P2002` ⇒ `409` با پیام
  «این کد ملی یا شماره موبایل قبلاً ثبت شده است» (الگوی `register/route.ts:121-126`).
- **دو فایل تست واحد** (الگو: `lib/settings/enrollment-deadline.spec.ts` برای توابع خالص،
  `lib/identity/status.spec.ts` برای `vi.mock` ی `db`):
  - `off-roster-registration.spec.ts`: `isOffRosterAllowed`/`offRosterApprovalMode` روی مقدار خالی،
    `'false'`، `'true'`، مقدار نامعتبر، و `offRosterApproval` ی ناشناخته ⇒ پیش‌فرض `ADMIN`.
  - `attendance.spec.ts`: `PENDING` ⇒ `423` با `reason: 'PENDING_APPROVAL'`؛ `PENDING` **و** `ABSENT`
    هم‌زمان ⇒ `PENDING_APPROVAL` اولویت دارد؛ `APPROVED` + `ABSENT` ⇒ `ABSENT`؛ نقش غیر `PERSONNEL` ⇒ `null`.

`test:` host (`PORT=4100 ETEBAR_KYC_PROVIDER=mock pnpm dev:etebar`)
```bash
cd /home/tech01/projects/atlas-platform/.claude/worktrees/etb-m6
pnpm --filter @atlas/etebar test   # دو فایل تست واحد بالا
V='{"nationalCode":"0499370899","birthDate":"1370/01/01","mobile":"09990000091","consent":true}'
curl -s -o /dev/null -w 'off %{http_code}\n' -X POST localhost:4100/api/auth/personnel/verify -H 'content-type: application/json' -d "$V"
# تنظیم را روشن کن (PUT /api/settings با نشست مدیر؛ allowOffRoster=true، offRosterApproval=ADMIN) و دوباره:
curl -s -o /dev/null -w 'on %{http_code}\n' -X POST localhost:4100/api/auth/personnel/verify -H 'content-type: application/json' -d "$V"
docker exec atlas-postgres-dev psql -U atlas -d etebar_db -Atc "select \"registrationApprovalStatus\", \"selfRegisteredOffRoster\" from \"Personnel\" where \"nationalCode\"='0499370899'"
```
> `0499370899` یک کد ملی معتبرِ خارج از `Personnel` است (در `packages/core/kyc` همان کد ملی معتبر
> تست‌هاست و در جدول سناریوی mock نیست ⇒ شاهکار و ثبت احوال هر دو `MATCHED`؛ چون رکوردی ندارد،
> `resolvePerson` ی `lib/identity/provider.ts:17-25` `null` می‌دهد و نام «کاربر آزمایشی» برمی‌گردد).
> موبایل `09990000091` در پرسوناهای `setup.mjs` نیست — قبل از تست با
> `select count(*) from "Personnel" where mobile='09990000091'` ⇒ `0` تأییدش کن.

`pass:` با تنظیم خاموش `off` ⇒ `404`؛ با تنظیم روشن `on` ⇒ `200`؛ کوئری psql **دقیقاً**
`PENDING|t` می‌دهد؛ و `POST /api/auth/identify` با `{"phone":"09990000091"}` بعد از تکمیل ثبت‌نام
HTTP `423` با پیام انتظار تأیید برمی‌گرداند. `pnpm --filter @atlas/etebar test` صفر شکست.
