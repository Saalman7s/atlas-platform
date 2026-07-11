# معرفی‌نامه از درخواست خرید اعتباری

> **هدف:** پرسنل پس از ثبت PR، با یک کلیک معرفی‌نامه بگیرد؛ QR فروشگاه را به همان PR هدایت کند.  
> **صفحه مرجع:** `/dashboard/purchase-requests/[id]` — صفحه مستقل معرفی‌نامه لازم نیست.

> **وضعیت (۱۴۰۵/۰۴/۲۱):** Session ۱ تا ۵ در برابر کدبیس تأیید شد — **پیاده‌سازی تکمیل شده**. فقط دو آیتم sync مستندات در Session ۵ باز مانده (پایین را ببینید). این فایل دیگر جزو «کار بعدی» در `ROADMAP.md` نیست.

---

## تصمیمات تأییدشده

| موضوع | تصمیم |
|-------|--------|
| زمان صدور | یک کلیک پرسنل در کارت inline روی PR |
| QR | کارت جدا در ستون راست، **بالای** «مراحل فرآیند» |
| فرمت شماره | فشرده ۱۳ رقمی: `YYYYMMSSNNNNN` (مثال: `1405010300003`) |
| `monthlyLimit` | **اعتبار باقیمانده** (`getAvailableCredit`) — نه سقف کل |
| انقضا | +۱۴ روز از صدور |
| کارت صدور | فقط تا قبل از `TERMS_SET`؛ QR تا پایان PR بماند |
| PDF | print مرورگر (`@atlas/print`) — فعلاً کافی است |
| لیست معرفی‌نامه‌ها | ردیف‌ها → PR متناظر (نه صفحه detail معرفی‌نامه) |

---

## وضعیت فعلی (شکاف‌ها)

- `Introduction.purchaseRequestId` در migration `20260510001851` حذف شده؛ API/فرم هنوز به آن اشاره می‌کنند ولی ذخیره نمی‌شود.
- `IntroductionForm` باگ دارد: Select «اعتبار» اشتباهاً `creditRequest.id` را در `purchaseRequestId` می‌گذارد.
- `pxd-generator.ts` در commit `ec0e853` اشتباهاً حذف شد (با `Personnel.pxdCode` اشتباه گرفته شده). منبع: `c1e270f`.
- QR، تولید خودکار شماره، کارت «دریافت معرفی‌نامه» در PR — وجود ندارد.

---

## Session 1 — Schema + `archive-code`

### Schema
```prisma
// Introduction
purchaseRequestId String? @unique
purchaseRequest   PurchaseRequest? @relation(...)

// PurchaseRequest
introduction Introduction?
```

- فایل‌ها: `packages/core/database/prisma/etebar/schema.prisma` + `apps/etebar/prisma/schema.prisma`
- Migration + `pnpm --filter @atlas/database db:generate:etebar`

### `apps/etebar/lib/utils/archive-code.ts`
بازگردانی از `c1e270f:apps/etebar/lib/utils/pxd-generator.ts` با rename و اصلاح فرمت.

```
YYYY (4) + MM (2) + SS (2) + NNNNN (5) = 13 رقم
```

| SS | موضوع |
|----|--------|
| 01 | درخواست اعتبار |
| 02 | درخواست خرید |
| 03 | معرفی‌نامه |
| 04 | قسط |
| 05 | ترفیع |
| 06 | قرارداد |

- سریال: per `organizationId + SS + YYYY + MM` — query آخرین `introNumber` با prefix
- Export: `generateArchiveCode(orgId, subject)`, `parseArchiveCode()`, `validateArchiveCode()`
- **تفاوت با `Personnel.pxdCode`:** PXD کد مالی پرسنل است؛ archive-code شماره سند بایگانی است.

### چک
- [x] migration اعمال
- [x] `tsc --noEmit` در etebar

---

## Session 2 — API

### `POST /api/introductions`
- `purchaseRequestId` اجباری در flow جدید (یا auto از context PR)
- validate: PR همان org، status ∈ `{PENDING}` برای صدور جدید
- یک intro per PR (`@unique`)
- auto: `introNumber` (SS=`03`), `expiryDate` (+14d), `monthlyLimit` = `getAvailableCredit(personnelId)`
- `contractId` = null (قرارداد فروشگاه نشان داده/ذخیره نمی‌شود)
- نقش `PERSONNEL`: فقط PR خودش

### `GET /api/purchase-requests/[id]`
- include `introduction: { id, introNumber, status, expiryDate, issueDate }`

### `GET /api/introductions` (لیست)
- include `purchaseRequest: { id, status }` برای لینک به PR

### چک
- [x] صدور تکراری → 409 (`purchaseRequestId` یونیک در schema، صدور دوم رد می‌شود)
- [x] introNumber یونیک per org (`archive-code.ts` + `apps/etebar/app/api/introductions/route.ts`)

---

## Session 3 — UI صفحه PR

**فایل:** `apps/etebar/app/dashboard/purchase-requests/[id]/page.tsx`

### ستون اصلی — کارت «دریافت معرفی‌نامه»
| وضعیت PR | نمایش |
|----------|--------|
| `PENDING` + بدون intro | دکمه «صدور معرفی‌نامه» + خلاصه (فروشگاه، اعتبار باقیمانده، انقضا) |
| `PENDING` + دارد intro | پیش‌نمایش print + دکمه چاپ/PDF |
| `TERMS_SET`+ | کارت صدور **مخفی**؛ فقط لینک/خلاصه intro اگر وجود دارد |

- پرسنل: فیلدهای پرسنل/فروشگاه/شماره/قرارداد نمایش داده نشوند (backend set می‌کند)
- مدیر: فیلد `note` اختیاری در دیالوگ صدور

### ستون راست — کارت QR (بالای «مراحل فرآیند»)
- فقط وقتی intro صادر شده
- QR → `{NEXTAUTH_URL}/dashboard/purchase-requests/{id}`
- زیر QR: شماره معرفی‌نامه + تاریخ انقضا
- تا `COMPLETED`/`REJECTED` نمایش داده شود

### کامپوننت پیشنهادی
- `_components/introduction-issue-card.tsx` ✅ ساخته شد
- `_components/purchase-request-qr-card.tsx` — با نام `introduction-card.tsx` پیاده‌سازی شد (تولید QR با پکیج `qrcode`)

### چک
- [ ] پرسنل یک کلیک → intro ایجاد → QR ظاهر (کد آماده — QA دستی روی dev container باقی مانده)
- [ ] فروشگاه QR اسکن → PR → «تعیین شرایط» (کد آماده — QA دستی باقی مانده)

---

## Session 4 — لیست معرفی‌نامه‌ها + پاکسازی فرم

### `introductions-table.tsx`
- کلیک ردیف / «مشاهده» → `/dashboard/purchase-requests/{purchaseRequestId}`
- اگر `purchaseRequestId` null (legacy): fallback به `/dashboard/introductions/[id]`

### `introduction-form.tsx`
- prop `mode: 'fromPurchaseRequest' | 'admin'` — flow جدید فقط از PR inline استفاده می‌کند
- حذف/اصلاح Select اعتبار معیوب
- صفحه `/introductions/new` — redirect به PR یا deprecate (فقط admin)

### `introductions/new/page.tsx`
- اگر `?purchaseRequestId=` → redirect به PR

### چک
- [x] لیست introductions → PR درست لینک می‌شود (`introductions-table.tsx` — کلیک ردیف/مشاهده → `router.push` به `purchase-requests/{purchaseRequest.id}`)

---

## Session 5 — Print + QA

### Print
- [x] QR روی `introductions/[id]/print/page.tsx` — پیاده‌سازی شد
- [x] دکمه «چاپ / PDF» — `print-button.tsx` موجود است

### QA دستی (هنوز روی dev container انجام نشده)
1. پرسنل PR ثبت → صدور intro → QR
2. فروشگاه QR → PR → set terms → کارت صدور مخفی، QR بماند
3. `monthlyLimit` روی print = اعتبار باقیمانده
4. شماره `1405010300001`، `1405010300002` sequential در ماه
5. intro دوم برای همان PR → خطا

### Docs
- [ ] به‌روز `process/02-KHARIDE-ETEBARI.md` — مرحله ۱.۵ صدور معرفی‌نامه
- [ ] `IMPLEMENTATION_MAP.md` — یادداشت redirect لیست

---

## فایل‌های کلیدی

```
packages/core/database/prisma/etebar/schema.prisma
apps/etebar/lib/utils/archive-code.ts          ← جدید (از pxd-generator)
apps/etebar/app/api/introductions/route.ts
apps/etebar/app/api/purchase-requests/[id]/route.ts
apps/etebar/app/dashboard/purchase-requests/[id]/page.tsx
apps/etebar/app/dashboard/purchase-requests/_components/introduction-issue-card.tsx
apps/etebar/app/dashboard/purchase-requests/_components/purchase-request-qr-card.tsx
apps/etebar/app/dashboard/introductions/_components/introductions-table.tsx
```

## Git reference

```bash
git show c1e270f:apps/etebar/lib/utils/pxd-generator.ts  # منبع archive-code
git show ec0e853 -- apps/etebar/lib/utils/pxd-generator.ts # حذف اشتباهی
```

## Dependency

```bash
pnpm --filter @atlas/etebar add qrcode
pnpm --filter @atlas/etebar add -D @types/qrcode
```
