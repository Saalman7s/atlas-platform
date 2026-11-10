# کارت ۳ — پکیج `@atlas/erpnext` (کلاینت REST ی عمومی ERPNext/Frappe)

> SMO-M41 · موج الف · کارگر impl-build · مالک مسیر: `packages/core/erpnext/**` + فقط ردیف‌های لازم در `pnpm-lock.yaml` · برنامه: `../PLAN.md` §۲

## هدف
کلاینت **عمومی** (بی دانستن Project/Task؛ واحدهای خرید/انبار هم از آن استفاده می‌کنند) که فقط سمت سرور اجرا می‌شود.
الگوی پکیج: `packages/core/sms` (package.json با `main: ./dist/index.js`، `build`، `typecheck`؛ tsconfig) — همان را دنبال کن.
تست: vitest مثل `packages/core/kyc` (`"test": "vitest run"`)؛ AGENTS.md برای پکیج‌ها `*.spec.ts` در `src/`.
**هیچ `@/*`.** وابستگی runtime صفر (فقط `fetch` ی Node ≥ 22).

## API
```ts
createErpClient({ baseUrl, host?, auth: { apiKey, apiSecret }, timeoutMs = 8000, retries = 2, fetch? })
client.getList<T>(doctype, { fields?, filters?, orFilters?, orderBy?, limit?, start? }): Promise<T[]>   // GET /api/resource/:dt  ⇒ .data
client.getDoc<T>(doctype, name): Promise<T>                                                              // GET /api/resource/:dt/:name
client.insert<T>(doctype, doc): Promise<T>                                                               // POST
client.update<T>(doctype, name, patch): Promise<T>                                                       // PUT
client.callMethod<T>(method, args?, { httpMethod?: 'GET'|'POST' }): Promise<T>                           // /api/method/:m ⇒ .message
client.getCount(doctype, filters?)  // راحتی روی callMethod('frappe.client.get_count')
```
- `fields`/`filters` به JSON در querystring؛ `limit` ⇒ `limit_page_length`، `start` ⇒ `limit_start`، `orderBy` ⇒ `order_by`. نام doctype/name با `encodeURIComponent`.
- هدر `Authorization: token key:secret`، `Accept: application/json`؛ `host` اگر داده شد ⇒ هدر `Host` (و برای مطمئن‌شدن `X-Frappe-Site-Name`).
- **خطاها** — یک کلاس پایه `ErpError` (`status`, `code`, `message`, `excType?`, `serverMessages?`) و زیرنوع‌ها:
  `ErpUnavailableError` (502/503/504، timeout، ECONNREFUSED — پیام فارسی «ERP در دسترس نیست»)، `ErpAuthError` (401/403)،
  `ErpNotFoundError` (404 / `DoesNotExistError`)، `ErpValidationError` (417 / `ValidationError`؛ `_server_messages` ی Frappe را parse کن — JSON
  دوبار رمز‌شده). `isErpUnavailable(e)` برای UI.
- timeout با `AbortController` (پیش‌فرض ۸s). **retry فقط برای ErpUnavailable و فقط درخواست‌های GET** (و callMethod با GET)، backoff
  ۳۰۰ms × ۲^n؛ POST/PUT هرگز تکرار نشود (یکتا نبودن).
- هیچ secret در `message` خطا یا لاگ.

## پذیرش
1. `node_modules/.bin/tsc --noEmit -p packages/core/erpnext` سبز؛ `build` ⇒ `dist/`.
2. `vitest run` با **سرور fake** (`node:http` روی پورت تصادفی، نه mock ی fetch): دست‌کم — querystring ی getList، `.data`/`.message`، Host هدر،
   401⇒AuthError، 404⇒NotFound، 417 با `_server_messages`⇒Validation و پیام، 502 دو بار سپس 200 ⇒ موفق با ۳ تماس، 502 روی POST ⇒ ۱ تماس و
   Unavailable، timeout ⇒ Unavailable. همه سبز؛ تعداد تست را گزارش کن.
3. `README.md` کوتاه پکیج.
4. اسکریپت دود `packages/core/erpnext/scripts/smoke.mjs` (روی dist): `getList('Project')` با env `ERPNEXT_DEV_BASE_URL/HOST/PROVISIONER_*`
   (env-file `apps/smart-org/.env.local` اگر هست). نبود کلیدها ⇒ «منتظر کارت ۱ ی CORE» در گزارش؛ بود ⇒ آرایه.
5. `pnpm install` در ریشه (روی میزبان، نه کانتینر) تا workspace پکیج را ببیند؛ lockfile فقط ردیف همین پکیج تغییر کند.

## کامیت
`git add packages/core/erpnext pnpm-lock.yaml` فقط؛ `feat(core): @atlas/erpnext REST client with typed errors, timeout and GET retry (SMO-M41 card 3)`.
checkout مشترک: هیچ فایل دیگری stage نشود. به `apps/smart-org/package.json` دست نزن (کارت ۵ وابستگی را اضافه می‌کند).
