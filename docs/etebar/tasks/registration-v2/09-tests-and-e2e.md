## کارت ۰۹ — تست واحد و به‌روزرسانی اسکریپت‌های e2e

`agent:` impl-feature · `commit:` `test(etebar):`
`paths:`
- `apps/etebar/scripts/e2e-phase-a/{setup,flow,run14,deadline}.mjs`
- `apps/etebar/scripts/e2e-phase-a/README.md`
- `apps/etebar/scripts/e2e-phase-a/offroster.mjs` (تازه، اگر لازم شد — پایین)

> تست واحد مال این کارت **نیست** — دو فایل `.spec.ts` ی تازه را کارت ۰۶ نوشته است.

`copy:` `apps/etebar/scripts/e2e-phase-a/flow.mjs` و `run14.mjs` خودشان مبدأند — ساختار
`Client`/`check`/`sql` ی `lib.mjs` و الگوی `register()`/`signIn()` می‌ماند، فقط بدنهٔ درخواست‌ها عوض می‌شود.

`spec:` `PACK.md` تصمیم‌های ۱، ۲، ۵، ۶ · `apps/etebar/scripts/e2e-phase-a/README.md`

`must:`
- **`flow.mjs` دو جای شکسته دارد و هر دو باید عوض شوند:**
  - `register()` خط ۱۶-۱۹: بدنهٔ `verify` دیگر `mode`/`personnelCode`/`firstName`/`lastName` ندارد —
    فقط `{ nationalCode, birthDate, mobile, consent }`.
  - `signIn()` خط ۳۳-۴۰: ورود با OTP حذف شده. به `c.signIn('password', { identifier: p.mobile,
    password: 'Test-123456' })` تبدیل شود (همان رمزی که `register()` خط ۲۵ تنظیم می‌کند) و
    فراخوانی `POST /api/auth/login-otp/send` حذف شود — آن route دیگر وجود ندارد (کارت ۰۵).
- `deadline.mjs`: بدنه‌های `verify` در خط ۵۰-۵۱ و ۱۴۲ و ۱۵۸ به همان شکل تخت بیایند، و
  فراخوانی `login-otp/send` خط ۱۰۱ حذف/جایگزین شود.
- `setup.mjs`: ردیف `{ key: 'identity_mode_registration', value: 'enforce' }` خط ۲۷ **حذف** شود —
  این کلید دیگر اثری ندارد (کارت ۰۲). `identity_mode_share_purchase` بماند. ساخت پرسنل با
  `employmentType: 'PERMANENT'` خط ۳۶ **بماند** — آن دادهٔ مدیر است، نه ورودی عضو.
- دو ردیف تازه به `setup.mjs` اضافه شود: `registration.allowOffRoster = 'false'` و
  `registration.offRosterApproval = 'ADMIN'`، تا حالت پایه قطعی باشد.
- `run14.mjs`: پرسونای **K** (`0010000011` = شاهکار `NOT_MATCHED`) باید هم‌چنان ثبت‌نام را رد کند
  (خط ۱۰-۱۳) — چون احراز همیشه `enforce` است، این سناریو **قوی‌تر** شده، نه بی‌اثر. متن `check` را
  از «(enforce)» به «(همیشه enforce)» عوض کن.
- سناریوی تازه در `run14.mjs` (یا یک فایل `offroster.mjs` اگر `run14.mjs` از ~۲۰۰ خط گذشت):
  ۱) کد ملی خارج از فهرست با تنظیم خاموش ⇒ `404` و `NOT_IN_ROSTER`.
  ۲) تنظیم روشن + `ADMIN` ⇒ ثبت‌نام کامل، `registrationApprovalStatus='PENDING'`،
     `identify` ⇒ `423`.
  ۳) `PATCH` تأیید مدیر ⇒ `identify` ⇒ `200` و ورود با رمز موفق.
- `README.md`: جدول ترتیب اجرا و خط «پیش‌نیاز» به‌روز شود (رمز به‌جای OTP برای ورود؛ کلیدهای تازه).
  هیچ IP، پورت، ساعت cron یا محتوای بلوک کدی که در آن فایل هست را عوض نکن.
- داده‌ی مصنوعی فقط — کد ملی `99000000x` و موبایل `0999000000x`. هیچ شخص واقعی، هیچ رمز واقعی.

`test:` host (دیتابیس dev تازه، `PORT=4100 ETEBAR_KYC_PROVIDER=mock pnpm dev:etebar`)
```bash
cd /home/tech01/projects/atlas-platform/.claude/worktrees/etb-m6
pnpm --filter @atlas/etebar test
node apps/etebar/scripts/e2e-phase-a/setup.mjs && node apps/etebar/scripts/e2e-phase-a/run14.mjs
grep -c 'login-otp' apps/etebar/scripts/e2e-phase-a/*.mjs | grep -v ':0' | wc -l
```

`pass:` `vitest` با `0 failed` تمام می‌شود (≥ ۲۱ فایل تست — دو فایل تازه‌اش مال کارت ۰۶ است)؛ خط آخر `run14.mjs` دو عدد **برابر**
چاپ می‌کند (مثل `28/28 ✅` — این اسکریپت کد خروجی غیرصفر نمی‌دهد، `lib.mjs:70-75` فقط می‌شمارد، پس
معیار همان خط آخر است)؛ دستور سوم `0` می‌دهد (هیچ اسکریپتی دیگر `login-otp` را صدا نمی‌زند).

> اگر تنها `❌` ها مربوط به درگاه زیبال بودند (`paymentUrl` در پیام)، کارت را سبز **نکن** — آن بخش
> به سرویس بیرونی وصل است و خارج از دامنهٔ این فاز؛ عین خروجی را گزارش کن و از مدیر بپرس.
