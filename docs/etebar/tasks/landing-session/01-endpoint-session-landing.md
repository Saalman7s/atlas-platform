## کارت ۰۱ — endpoint سبک `GET /api/session/landing`

`agent:` impl-build · `commit:` `feat(etebar):`
`paths:`
- `apps/etebar/app/api/session/landing/route.ts`

`copy:` `apps/etebar/app/api/shares/me/route.ts` — **ساختار و lookup** از آن بردار، نه حجمش.
lookup ی پرسنل عیناً خطوط ۱۹-۲۷ (تطبیق `mobile = user.phone` یا `email = user.email`،
`deletedAt: null`). محاسبهٔ `hasOpenPurchase` عیناً خطوط ۳۷-۳۹. گیت مهلت عیناً به سبک
`apps/etebar/app/api/shares/purchase/route.ts:41-46`. همسایه‌های سبک‌تر برای شکل route:
`apps/etebar/app/api/session/organizations/route.ts`.

`spec:` `PACK.md` §۷ (`SessionAreaEnvelope<LandingShareState>`) و §۲ بند ۳ و بند ۴

`must:`
- `export const dynamic = 'force-dynamic'` و هدر `Cache-Control: no-store` روی هر پاسخ.
- `requireSession()` از `@/lib/api-helpers`. null ⇒ `401` با بدنهٔ `{ signedIn: false }`.
  (یادداشت: `proxy.ts:27-28` برای بازدیدکنندهٔ بی‌کوکی **قبل** از این route جواب ۴۰۱ می‌دهد —
  همان هم برای جزیره «مهمان» معنا می‌شود. این را عوض نکن.)
- پرسنل پیدا نشد ⇒ `200` با `{ signedIn: true, displayName, data: { member: false, shareQuantity: null, purchase: null } }`.
  **۴۰۴ نده** — مدیر بی `Personnel` یک حالت عادی است، نه خطا (`PACK.md` §۲ بند ۴).
- `displayName` = `user.name`. **هیچ فیلد دیگری از `Personnel` یا `User` به کلاینت نرود** —
  نه کد ملی، نه موبایل، نه ایمیل، نه `membershipNumber`، نه `identityProblems`، نه فهرست `purchases`.
- ترتیب تعیین `purchase.state` — **عیناً همین، و هیچ قاعده‌ای بازنویسی نشود**:
  ۱. `rule = purchaseQuantityRule(quantity, hasOpenPurchase, await getShareSettings())`
  ۲. `user.role === 'PERSONNEL' && isPurchaseClosed(await getEnrollmentSettings())` ⇒ `CLOSED` با
     `message = enrollmentClosedMessage(settings)`
  ۳. `!(await getShareEligibility(personnel)).ok` ⇒ `CLOSED` با
     `message = shareEligibilityMessage(reason, await getTenantName(personnel.organizationId))`
  ۴. `hasOpenPurchase` ⇒ `AWAITING_APPROVAL`، `message: null`
  ۵. `rule.kind === 'BLOCKED'` ⇒ `CLOSED`، `message: null`
  ۶. وگرنه ⇒ `OPEN`، `message: null`
- `getShareEligibility` کل رکورد `Personnel` را می‌خواهد (roster، حضور، فیلدهای پروفایل، snapshot
  احراز) ⇒ `findFirst` را **بی** `select` بگذار، مثل `shares/me`. ولی `share` را سبک بگیر:
  `{ select: { quantity: true, purchases: { select: { status: true } } } }` — نه `take: 50` و نه
  `include` ی کامل.
- **هیچ استعلام هویتی زده نشود.** `verifyPersonnel` و `@atlas/kyc` در این فایل نیایند؛ شاخهٔ
  `PROVIDER_ERROR` ی `shares/purchase/route.ts:63-80` **کپی نشود** (آن مال خرید واقعی است و پول دارد).
- `export const revalidate` ننویس؛ این route ایستا نیست و نباید باشد.

`test:` host (`PORT=4100 ETEBAR_KYC_PROVIDER=mock pnpm dev:etebar`)
```bash
cd /home/tech01/projects/atlas-platform/.claude/worktrees/etb-m6/apps/etebar/scripts/e2e-phase-a
node -e "const{Client}=await import('./lib.mjs');const c=new Client('m');await c.signIn('password',{identifier:'saeed@aatilis.ir',password:'123456'});console.log(JSON.stringify((await c.req('GET','/api/session/landing')).json))" --input-type=module
curl -s -o /dev/null -w 'anon %{http_code}\n' http://localhost:4100/api/session/landing
```
`pass:` درخواست بی‌کوکی ⇒ `401`. درخواست مدیر ⇒ `200` و بدنه‌اش `"signedIn":true` و یک
`"member":` دارد و رشته‌های `nationalCode`/`mobile`/`membershipNumber` در آن **نیست**
(`grep -c` روی خروجی ⇒ صفر). `pnpm --filter @atlas/etebar typecheck` صفر خطا.
