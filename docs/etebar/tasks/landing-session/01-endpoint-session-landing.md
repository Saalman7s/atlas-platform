## کارت ۰۱ — endpoint سبک `GET /api/session/landing`

`agent:` impl-build · `commit:` `feat(etebar):`
`paths:`
- `apps/etebar/app/api/session/landing/route.ts`

> ⚠️ **این کارت در ۱۴۰۵/۰۸/۰۹ بازنویسی شد** (پاسخ سعید: «کلا فاز منفی در سامانه نباید داشته
> باشیم»). نسخهٔ قبلی یک ماشین حالت شش‌مرحله‌ای با متن دلیل داشت؛ همهٔ آن **حذف** شد. اگر جایی
> نسخهٔ قدیمی را دیدی (مثلاً در حافظهٔ یک گزارش)، این فایل مقدم است.

`copy:` `apps/etebar/app/api/shares/me/route.ts` — **ساختار و lookup** از آن بردار، نه حجمش.
lookup ی پرسنل همان خطوط ۱۹-۲۷ (تطبیق `mobile = user.phone` یا `email = user.email`،
`deletedAt: null`) ولی این‌بار **با `select`** (پایین را ببین). گیت مهلت عیناً به سبک
`apps/etebar/app/api/shares/purchase/route.ts:40-46`. همسایهٔ سبک‌تر برای شکل route:
`apps/etebar/app/api/session/organizations/route.ts`.

`spec:` `PACK.md` §۷ (`SessionAreaEnvelope<LandingShareState>`) · §۱۰ بندهای ۱-۴ · §۲ بند ۴

`must:`
- `export const dynamic = 'force-dynamic'` و هدر `Cache-Control: no-store` روی هر پاسخ.
- `requireSession()` از `@/lib/api-helpers`. null ⇒ `401` با بدنهٔ `{ signedIn: false }`.
  (یادداشت: `proxy.ts:27-28` برای بازدیدکنندهٔ بی‌کوکی **قبل** از این route جواب ۴۰۱ می‌دهد —
  همان هم برای جزیره «مهمان» معنا می‌شود. این را عوض نکن.)
- پرسنل پیدا نشد ⇒ `200` با
  `{ signedIn: true, displayName, data: { member: false, shareQuantity: null, purchaseOpen: false } }`.
  **۴۰۴ نده** — مدیر بی `Personnel` یک حالت عادی است، نه خطا (`PACK.md` §۲ بند ۴).
- `displayName` = `user.name`. **هیچ فیلد دیگری از `Personnel` یا `User` به کلاینت نرود** —
  نه کد ملی، نه موبایل، نه ایمیل، نه `membershipNumber`، نه `identityProblems`، نه فهرست
  `purchases`، نه هیچ پیام یا دلیل.
- **تمام منطق، همین سه خط است — چیزی به آن اضافه نکن:**
  ```ts
  const personnel = await db.personnel.findFirst({ where: { OR: [...], deletedAt: null }, select: { id: true } })
  const share = personnel ? await db.share.findUnique({ where: { personnelId: personnel.id }, select: { quantity: true } }) : null
  const purchaseOpen = !!personnel && !(user.role === 'PERSONNEL' && isPurchaseClosed(await getEnrollmentSettings()))
  ```
  `isPurchaseClosed` و `getEnrollmentSettings` از `@/lib/settings/enrollment-deadline`.
  `shareQuantity` = `personnel ? (share?.quantity ?? 0) : null`.
- 🔴 **این‌ها در این فایل ایمپورت یا صدا زده نمی‌شوند** (هر کدام فقط متن منفی تولید می‌کرد):
  `getShareEligibility` · `shareEligibilityMessage` · `purchaseQuantityRule` · `getShareSettings` ·
  `enrollmentClosedMessage` · `getTenantName` · `getIdentityProblems` · `getLastCheckOutcomes`.
  اگر فکر کردی یکی لازم است، **کارت را عوض نکن — به مدیر بگو** (`PACK.md` §۱۰ بند ۴ و سؤال باز ۳).
- چون eligibility حذف شد، رکورد کامل `Personnel` لازم نیست ⇒ `select: { id: true }`. این **عمدی**
  است (کمینه‌سازی دادهٔ شخصی) و خلاف نسخهٔ قدیمی این کارت که `findFirst` بی `select` می‌خواست.
- **هیچ استعلام هویتی زده نشود.** `verifyPersonnel` و `@atlas/kyc` در این فایل نیایند؛ شاخهٔ
  `PROVIDER_ERROR` ی `shares/purchase/route.ts:63-80` **کپی نشود** (آن مال خرید واقعی است و پول دارد).
- `export const revalidate` ننویس؛ این route ایستا نیست و نباید باشد.
- ⛔ **مرورگر نه** (`PACK.md` §۸): این کارت فقط `curl`/API و `typecheck` می‌زند.

`test:` host (`PORT=4100 ETEBAR_KYC_PROVIDER=mock pnpm dev:etebar`)
```bash
cd /home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7
pnpm --filter @atlas/etebar typecheck
curl -s -o /dev/null -w 'anon %{http_code}\n' http://localhost:4100/api/session/landing
cd apps/etebar/scripts/e2e-phase-a
node --input-type=module -e "const{Client}=await import('./lib.mjs');const c=new Client('m');await c.signIn('password',{identifier:'saeed@aatilis.ir',password:'123456'});console.log(JSON.stringify((await c.req('GET','/api/session/landing')).json))" | tee /tmp/etb-landing-01.json
grep -cE 'nationalCode|mobile|membershipNumber|identityProblems|message|reason' /tmp/etb-landing-01.json
```
یک عضو واقعی هم بسنج (فیکسچر را با SQL پیدا کن، با توصیف نام نبر — `PROMPTS.md` §۵):
```sql
select u.phone from "User" u join "Personnel" p on p.mobile=u.phone join "Share" s on s."personnelId"=p.id
 where u.password is not null and p."deletedAt" is null limit 5;
```
و گیت مهلت را با SQL روشن/خاموش کن و هر دو حالت را بسنج (مقدار اولیه را **برگردان**):
```bash
docker exec atlas-postgres-dev psql -U atlas -d etebar_db -Atc \
  "update \"SystemSetting\" set value='true' where key='enrollment.closePurchase'"
docker exec atlas-postgres-dev psql -U atlas -d etebar_db -Atc \
  "update \"SystemSetting\" set value='2020-01-01' where key='enrollment.deadlineDate'"
```

`pass:` هر پنج مورد مشاهده‌شده و در گزارش نقل‌شده:
۱. درخواست بی‌کوکی ⇒ `401`.
۲. مدیر بی `Personnel` ⇒ `200` و بدنه‌اش دقیقاً `"member":false` و `"shareQuantity":null` و
   `"purchaseOpen":false` دارد.
۳. خروجی `grep -cE` بالا ⇒ **۰** (هیچ فیلد شخصی و هیچ `message`/`reason` در پاسخ نیست).
۴. عضو با مهلت باز ⇒ `"purchaseOpen":true`؛ همان عضو با مهلت گذشته + `closePurchase=true` ⇒
   `"purchaseOpen":false` (و تنظیمات به مقدار اولیه برگشت).
۵. `pnpm --filter @atlas/etebar typecheck` صفر خطا، و
   `grep -cE "getShareEligibility|purchaseQuantityRule|enrollmentClosedMessage|shareEligibilityMessage" apps/etebar/app/api/session/landing/route.ts` ⇒ **۰**.
