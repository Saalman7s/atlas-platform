## کارت ۰۴ — بستن APIهای اعتبار سمت سرور

`agent:` impl-build · `commit:` `feat(etebar):`
`paths:`
- `apps/etebar/app/api/credits/**` (۶ فایل `route.ts`)
- `apps/etebar/app/api/installments/**` (۵)
- `apps/etebar/app/api/introductions/**` (۴)
- `apps/etebar/app/api/introduction-requests/**` (۳)
- `apps/etebar/app/api/purchase-requests/**` (۸)
- `apps/etebar/app/api/settlements/**` (۱)
- `apps/etebar/app/api/personnel/me/credit-summary/route.ts` (۱)

> ⛔ **پیش‌شرط:** کارت ۰۰ سبز.
> 🔸 **۲۸ فایل، ولی «یک خط را ۲۸ بار کپی کن» نیست** — §۳ ی `PACK.md` سه شکل مختلف گیت را
> اندازه گرفت. در هر فایل باید **قضاوت کنی که گیت کجا بنشیند**، وگرنه شاخهٔ `SUPER_ADMIN` را
> می‌شکنی یا گیت را جایی می‌گذاری که هرگز اجرا نمی‌شود.

`copy:`
- محل نشستن گیت: عیناً الگوی گیت مهلت در `apps/etebar/app/api/shares/purchase/route.ts:40-46` —
  **بلافاصله پس از `requireSession()` و پیش از هر پرس‌وجوی دیتابیس**.
- شکل پاسخ ۴۰۳: `creditModuleDisabledResponse()` ی کارت ۰۰ (الگوی بدنه‌اش از
  `lib/settings/enrollment-deadline.ts:108-114` آمده).

`spec:` `PACK.md` §۲ بند ۲ · §۳ (جدول APIها) · §۷ (کد خطا)

`must:`
- در **هر** تابع `GET`/`POST`/`PUT`/`PATCH`/`DELETE` ی هر ۲۸ فایل، پس از گرفتن `user`:
  ```ts
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  ```
  از `@/lib/credit-module`. برای routeهایی که با `requireRole(...)` در `try/catch` کار می‌کنند
  (مثل `settlements/close-period`)، گیت **داخل** همان `try` و بعد از گرفتن `user` بنشیند.
- 🔴 **گیت بالاتر از گیت نقش موجود بنشیند، نه پایین‌تر** — وگرنه یک `PERSONNEL` اول ۴۰۳ ی
  «دسترسی غیرمجاز» می‌گیرد و کد `CREDIT_MODULE_DISABLED` هرگز دیده نمی‌شود، و تست کارت ۰۷
  (که همین کد را می‌سنجد) شکست می‌خورد.
- 🔴 **`SUPER_ADMIN` هرگز ۴۰۳ نمی‌گیرد** — این تماماً در `isCreditLockedFor` است؛ در این ۲۸
  فایل **هیچ** شرط نقشی تازه ننویس و هیچ لیترال `'SUPER_ADMIN'` تایپ نکن.
- 🔴 **هیچ گیت نقش موجودی حذف یا شل نشود.** گیت تازه **اضافه** می‌شود. اگر دیدی یک route گیت
  نقش کم دارد (مثلاً `purchase-requests/active/route.ts` و `personnel/me/credit-summary/route.ts`
  امروز **هیچ** گیت نقشی ندارند)، **درستش نکن** — آن یک ایراد authz ی جدا است، در گزارش بنویس و
  به مدیر بسپار. این کارت دامنه‌اش «کلید اعتبار» است، نه بازبینی authz.
- فهرست دقیق فایل‌ها را خودت با این دستور بساز (و تعداد را در گزارش نقل کن):
  ```bash
  find apps/etebar/app/api/credits apps/etebar/app/api/installments \
       apps/etebar/app/api/introductions apps/etebar/app/api/introduction-requests \
       apps/etebar/app/api/purchase-requests apps/etebar/app/api/settlements \
       apps/etebar/app/api/personnel/me/credit-summary -name route.ts | sort
  ```
  عدد انتظاری **۲۸** است (سنجیدهٔ ۱۴۰۵/۰۸/۰۹). اگر عدد دیگری دیدی، یعنی یک agent موازی فایل
  اضافه کرده ⇒ به مدیر بگو، حذفش نکن.
- 🚫 این مسیرها **لمس نشوند** (اعتبار نیستند، §۳): `app/api/shares/**` ·
  `app/api/suppliers/**` · `app/api/contracts/**` · `app/api/revenues/**` · `app/api/expenses/**`
  · `app/api/profit-loss/**` · `app/api/dashboard/**` · `app/api/personnel/[id]/**`.
  ⚠️ `app/api/personnel/[id]/credit-info|credits|credit-summary|installments|introductions`
  **عمداً** بیرون‌اند: مسیر `[id]` ابزار مدیر برای دیدن پروندهٔ یک پرسنل است و §۳ آن را فهرست
  نکرده. اگر فکر می‌کنی باید بسته شود، در گزارش بنویس — خودسرانه اضافه نکن.
- ⛔ **مرورگر نه.**

`test:` host (`PORT=4100 ETEBAR_KYC_PROVIDER=mock pnpm dev:etebar`)
با کلاس `Client` ی `apps/etebar/scripts/e2e-phase-a/lib.mjs` برای **دو** نقش وارد شو
(یک `SUPER_ADMIN` و یک غیر-`SUPER_ADMIN` — با SQL پیدایشان کن، با توصیف نام نبر):
```sql
select email, phone, role from "User" where password is not null and role='SUPER_ADMIN' limit 3;
select email, phone, role from "User" where password is not null and role in ('ADMIN','OPERATOR','PERSONNEL') limit 10;
```
و این پنج مسیر عضومحور (§۳) را با کلید **خاموش** و **روشن** بسنج:
```
GET /api/personnel/me/credit-summary
GET /api/purchase-requests/active
GET /api/purchase-requests
GET /api/introduction-requests
GET /api/credits/stats
```
```bash
cd /home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7
pnpm --filter @atlas/etebar typecheck
grep -rlc "isCreditLocked" apps/etebar/app/api/credits apps/etebar/app/api/installments \
  apps/etebar/app/api/introductions apps/etebar/app/api/introduction-requests \
  apps/etebar/app/api/purchase-requests apps/etebar/app/api/settlements \
  apps/etebar/app/api/personnel/me/credit-summary | wc -l      # انتظار: ۲۸
# شمارش لیترال نقش — پیش از شروع کار یک بار بگیر و در پایان مقایسه کن (نباید زیاد شود):
grep -rn "'SUPER_ADMIN'" apps/etebar/app/api/credits apps/etebar/app/api/installments \
  apps/etebar/app/api/introductions apps/etebar/app/api/introduction-requests \
  apps/etebar/app/api/purchase-requests apps/etebar/app/api/settlements | wc -l
```
⚠️ این فایل‌ها از قبل لیترال `'SUPER_ADMIN'` دارند (داخل `FULL_ACCESS_ROLES` ی محلی) ⇒ عدد
انتظاری **صفر نیست**؛ انتظار این است که **عوض نشود**. عدد قبل و بعد را نقل کن.

`pass:` جدول در گزارش با این مشاهده‌ها:
۱. کلید **خاموش** + نقش غیر-`SUPER_ADMIN` ⇒ هر پنج مسیر `403` و بدنه‌شان رشتهٔ
   `"CREDIT_MODULE_DISABLED"` دارد (عدد و بدنه نقل شود).
۲. کلید خاموش + `SUPER_ADMIN` ⇒ هیچ‌یک `403` ی `CREDIT_MODULE_DISABLED` نمی‌دهد (۲۰۰ یا ۴۰۴ ی
   داده‌ای مجاز است).
۳. کلید **روشن** ⇒ همان پنج مسیر برای همان نقش غیر-`SUPER_ADMIN` عیناً مثل قبل از این کارت
   جواب می‌دهند (صفر رگرسیون؛ کد وضعیت قبل و بعد را کنار هم بگذار).
۴. `grep -rlc … | wc -l` ⇒ **۲۸** (هیچ فایلی جا نمانده).
۵. شمارش لیترال `'SUPER_ADMIN'` **عوض نشده** (شرط نقش تازه‌ای در این فایل‌ها نوشته نشده).
۶. `typecheck` صفر خطا، و کلید در پایان **خاموش** (پیش‌فرض).
