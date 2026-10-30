## کارت ۰۳ — تنظیمات: «ثبت‌نام خارج از فهرست» + بی‌اثر شدن حالت احراز ثبت‌نام

`agent:` impl-feature · `commit:` `feat(etebar):`
`paths:`
- `apps/etebar/lib/constants/settings.ts`
- `apps/etebar/app/dashboard/settings/_components/registration-settings-form.tsx` (تازه)
- `apps/etebar/app/dashboard/settings/_components/settings-tabs.tsx`
- `apps/etebar/app/dashboard/settings/_components/identity-settings-form.tsx`

`copy:` `apps/etebar/app/dashboard/settings/_components/enrollment-deadline-form.tsx` — همین الگو، چون
آن هم یک گروه کوچک با `Switch` + مقدار متنی است و با `useUpdateSystemSettings` مستقیم PUT می‌زند (نه
`useSettingsForm` ی جدولی). تفاوت: به‌جای `JalaliDatePicker`/`Textarea`، یک `Switch` و یک `Select`.
الگوی `Select` ی تنظیمات: `identity-settings-form.tsx:62-80` با `SETTINGS_SELECT_OPTIONS`.

`spec:` `PACK.md` → «قرارداد مشترک کارت‌ها» (کلیدها) · تصمیم ۳ و ۵

`must:`
- دو ردیف تازه در `DEFAULT_SYSTEM_SETTINGS` با **عیناً** این کلیدها (کارت ۰۶ همین رشته‌ها را می‌خواند):
  - `{ key: 'registration.allowOffRoster', value: 'false', label: 'ثبت‌نام افراد خارج از فهرست پرسنل', group: 'registration', type: 'boolean' }`
  - `{ key: 'registration.offRosterApproval', value: 'ADMIN', label: 'نحوهٔ تأیید ثبت‌نام خارج از فهرست', group: 'registration', type: 'select' }`
- `SETTINGS_GROUPS.registration = 'ثبت‌نام'` و
  `SETTINGS_SELECT_OPTIONS['registration.offRosterApproval'] = ['NONE', 'ADMIN']`.
- کلیدهای تازه با مسیر موجود `ensureSystemSettings` به دیتابیس می‌رسند (upsert در اولین
  `GET /api/settings`) — **هیچ migration یا seed ی لازم نیست** و ننویس.
- تب تازهٔ `registration` در `settings-tabs.tsx` بین `enrollment` و `tools`، با
  `data-testid="settings-tab-registration"` (هم‌شکل بقیهٔ تب‌ها).
- در فرم تازه، وقتی `allowOffRoster` خاموش است `Select` ی تأیید **disabled** باشد، و زیر `Select`
  یک خط توضیح: `NONE` = «رکورد ساخته و ثبت‌نام کامل می‌شود» · `ADMIN` = «ثبت‌نام ثبت می‌شود ولی تا
  تأیید مدیر امکان ورود نیست».
- در `identity-settings-form.tsx`: ردیف `identity_mode_registration` **حذف نشود** (ممکن است در
  دیتابیس production مقدار داشته باشد) ولی `disabled` شود و زیرش یک خط:
  «احراز هویت ثبت‌نام از ۱۴۰۵/۰۸/۰۹ همیشه الزامی است؛ این تنظیم دیگر اثری ندارد.»
  ردیف `identity_mode_share_purchase` و `roster_enforce_share_purchase` **فعال بمانند**.
- RTL: `ps-`/`me-`، رنگ از توکن (`text-muted-foreground`, `border-input`)، `Button` ی `primary`.

`test:` host (`PORT=4100 ETEBAR_KYC_PROVIDER=mock pnpm dev:etebar`)
```bash
cd /home/tech01/projects/atlas-platform/.claude/worktrees/etb-m6
pnpm --filter @atlas/etebar typecheck
curl -s -c /tmp/c03 -b /tmp/c03 localhost:4100/api/settings | grep -o 'registration\.\(allowOffRoster\|offRosterApproval\)' | sort -u
```
> `GET /api/settings` نشست مدیر لازم دارد. با الگوی `apps/etebar/scripts/e2e-phase-a/lib.mjs`
> کلاس `Client` وارد شو (`saeed@aatilis.ir` / `123456`، provider ی `password`) یا یک اسکریپت
> موقت کوتاه بنویس — داخل `scripts/` کامیتش نکن.

`pass:` خروجی `grep` **دقیقاً دو سطر** `registration.allowOffRoster` و `registration.offRosterApproval`
است، و `select value from "SystemSetting" where key='registration.allowOffRoster'` مقدار `false`
برمی‌گرداند. typecheck صفر خطا.
