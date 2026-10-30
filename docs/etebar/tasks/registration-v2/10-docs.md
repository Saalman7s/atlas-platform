## کارت ۱۰ — مستندات: §۷.۳/۷.۴ بازنویسی، نقشه و ROADMAP

`agent:` impl-feature · `commit:` `docs(etebar):`
`paths:`
- `docs/etebar/features/IDENTITY_VERIFICATION.md`
- `docs/etebar/features/PERSONNEL_SIGNUP.md`
- `docs/etebar/tasks/IMPLEMENTATION_MAP.md`
- `docs/etebar/ROADMAP.md`

`copy:` لحن و ساخت جدول‌های همان `IDENTITY_VERIFICATION.md` (جدول‌های §۷.۲ برای کلید تنظیمات و
جدول `IdentityOutcome` برای کدهای خطا). سند فارسی است و مخاطبش توسعه‌دهنده‌های همین مخزن.

`spec:` `PACK.md` (شش تصمیم سعید + قرارداد مشترک) · `00-AUDIT-RESULT.md`

`must:`
- **§۷.۳ بازنویسی شود** به فرم سه‌فیلدی: کد ملی + تاریخ تولد + موبایل + رضایت. بندهای «نام»،
  «mode=CODE/NATIONAL» و «کد پرسنلی» حذف شوند. بند «چرا جلوی جعل را می‌گیرد» بازنویسی شود: الان
  مالکیت موبایل به نام همان کد ملی (شاهکار) تنها سد است، چون نام دیگر پرسیده نمی‌شود.
- **§۷.۴ («ثبت‌نام بازنشسته») جایش را به «ثبت‌نام خارج از فهرست» بدهد** — تنظیم `registration.allowOffRoster`،
  دو حالت `NONE`/`ADMIN`، وضعیت `PENDING` و گیت ورود ۴۲۳، صف تأیید مدیر. بنویس که مسیر خودثبت‌نامی
  بازنشسته (صفحه‌ها + `api/auth/personnel/retired/*`) حذف شد و بازنشستهٔ **در فهرست** از همان فرم واحد
  ثبت‌نام می‌کند.
- در §۷.۲ جدول `SystemSetting`: ردیف `identity_mode_registration` با یادداشت «از ۱۴۰۵/۰۸/۰۹ بی‌اثر —
  ثبت‌نام همیشه `enforce`» علامت بخورد، و دو کلید `registration.*` به جدول اضافه شوند.
- یک بند کوتاه «ورود» اضافه شود: رمز اول، OTP فقط برای `password/forgot/*`، provider ی `otp` در
  `packages/core/auth` **باقی** است چون `vakil-yar` مصرفش می‌کند و فقط در `apps/etebar/lib/auth.ts` فیلتر شد.
- خط ۸۲ و ۳۶۱ و ۸۷۹ و ۹۱۵ همان سند که `login-otp/send` را نام می‌برند به‌روز شوند (آن route حذف شده).
- `PERSONNEL_SIGNUP.md` خط ۳۳۳/۳۴۰/۳۸۸ که `login-otp/{send,verify}` را «پیاده‌شده» ثبت کرده‌اند
  اصلاح شوند.
- `IMPLEMENTATION_MAP.md`: مسیرهای تازه (صف تأیید، تنظیمات ثبت‌نام، `lib/settings/off-roster-registration.ts`)
  اضافه و مسیرهای حذف‌شده (`register/personnel/retired/**`، `api/auth/personnel/retired/**`،
  `api/auth/login-otp/**`، `api/auth/register`) برداشته شوند.
- `ROADMAP.md`: یک ردیف برای این فاز با وضعیت و هش کامیت‌ها.
- **به هیچ IP، پورت، مسیر، ساعت cron یا محتوای بلوک کد دست نزن.** این کارت متن را اصلاح می‌کند، نه
  مقادیر فنی را. هیچ عدد یا مثال تازه‌ای **اختراع نکن** — هر عددی که می‌نویسی باید از `PACK.md`،
  از `00-AUDIT-RESULT.md` یا از خروجی یک دستور باشد.
- تاریخ‌ها جلالی نوشته شوند (مثل بقیهٔ همان سند)، با معادل میلادی در پرانتز.

`test:` host
```bash
cd /home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7
grep -c 'login-otp' docs/etebar/features/IDENTITY_VERIFICATION.md docs/etebar/features/PERSONNEL_SIGNUP.md
grep -c -e 'registration.allowOffRoster' -e 'registration.offRosterApproval' -e 'PENDING_APPROVAL' docs/etebar/features/IDENTITY_VERIFICATION.md
grep -c -e 'register/personnel/retired' -e 'api/auth/login-otp' -e 'api/auth/personnel/retired' docs/etebar/tasks/IMPLEMENTATION_MAP.md
grep -n 'mode=CODE\|mode=NATIONAL\|ارکان ثالث' docs/etebar/features/IDENTITY_VERIFICATION.md | sed -n '1,5p'
```

`pass:` دستور اول برای هر دو فایل `0` می‌دهد (هر ارجاع باقی‌مانده باید صریحاً «حذف شد» بگوید؛ اگر
یک ارجاع تاریخی لازم است، در گزارش دلیلش را بنویس)؛ دستور دوم ≥ `3`؛ دستور سوم `0`؛ دستور چهارم
هیچ خطی داخل §۷.۳/۷.۴ چاپ نمی‌کند (ارجاع در بخش‌های تاریخی مثل §۱ «وضع موجود» اشکالی ندارد).
