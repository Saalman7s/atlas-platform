## کارت ۰۷ — صف تأیید ثبت‌نام در داشبورد مدیر

`agent:` impl-feature · `commit:` `feat(etebar):`
`paths:`
- `apps/etebar/app/dashboard/personnel/registration-approvals/**` (صفحه + `_components/`)
- `apps/etebar/app/api/personnel/registration-approvals/route.ts` (GET فهرست)
- `apps/etebar/app/api/personnel/registration-approvals/[id]/route.ts` (PATCH تأیید/رد)

`copy:`
- صفحهٔ فهرست: `apps/etebar/app/dashboard/introduction-requests/page.tsx` — **برای ساختار تخت**
  (`Container` + `Toolbar`/`ToolbarHeading`/`ToolbarActions` + `Suspense` با `Skeleton`)، نه برای
  آمار/فیلترهای پیچیدهٔ `personnel/page.tsx`. سربرگ `// Source:` ی خط ۱ همان فایل را نگه دار.
- جدول و badge: `apps/etebar/app/dashboard/personnel/_components/personnel-table.tsx` و
  `_components/status-badge.tsx` — الگوی `@tanstack/react-table` + `Badge` با variant از توکن.
- نقش‌ها و الگوی route مدیر: `apps/etebar/lib/identity/settings.ts:7` (`IDENTITY_ADMIN_ROLES`) و
  `requireSession` ی `apps/etebar/lib/api-helpers.ts`.

`spec:` `docs/etebar/features/IDENTITY_VERIFICATION.md` §۷.۷ · `PACK.md` تصمیم ۳

`must:`
- `GET /api/personnel/registration-approvals` فقط برای `IDENTITY_ADMIN_ROLES`؛ بقیه `403`.
  فیلتر: `{ registrationApprovalStatus: 'PENDING', deletedAt: null }`، مرتب بر `registrationRequestedAt`
  صعودی. فیلدهای برگشتی: `id, firstName, lastName, registryFirstName, registryLastName, nationalCode,
  mobile, birthDate, registrationRequestedAt, identityVerifiedAt`.
- `PATCH /api/personnel/registration-approvals/[id]` بدنه `{ action: 'APPROVE' | 'REJECT', note?: string }`:
  - `APPROVE` ⇒ `registrationApprovalStatus: 'APPROVED'`, `registrationReviewedAt`, `registrationReviewedById`
    (= `session.user.id`), `registrationReviewNote: note ?? null`.
  - `REJECT` ⇒ `'REJECTED'` + همان سه فیلد. `note` در `REJECT` **اجباری** باشد (`422` بی آن).
  - هر دو در یک `$transaction` با یک ردیف `ActivityLog` (`action: 'UPDATE'`, `entity: 'Personnel'`,
    `entityId: id`) — الگوی `app/api/auth/personnel/register/route.ts:114-118`.
  - رکوردی که `registrationApprovalStatus !== 'PENDING'` است ⇒ `409`.
  - **`Notification` ی عضو را نساز** و پیامک نفرست — تصمیمش گرفته نشده (سؤال باز در خلاصهٔ pack).
    پیام به عضو همان ۴۲۳ ی صفحهٔ ورود است که کارت ۰۶ ساخته.
- صفحه در `/dashboard/personnel/registration-approvals` با `metadata.title` فارسی؛ جدول با ستون‌های
  نام (نرمال‌شده) · نام ثبت احوال (خام، `dir="rtl"`) · کد ملی (`dir="ltr"`) · موبایل (`dir="ltr"`) ·
  تاریخ درخواست (**جلالی**، `toJalaliDateTime` از `@atlas/persian-date`) · دکمهٔ تأیید · دکمهٔ رد.
- رد کردن از یک `Dialog` با `Textarea` ی یادداشت بیاید؛ الگوی dialog:
  `apps/etebar/app/dashboard/personnel/_components/delete-dialog.tsx`.
- دکمه‌ها: `variant="primary"` برای تأیید، `variant="destructive"` برای رد.
  **`variant="success"` وجود ندارد** — `Badge` ی `success` دارد، `Button` ندارد.
- یک لینک به این صفحه در toolbar ی `/dashboard/personnel` **اضافه نکن** — آن فایل مال این کارت نیست.
  به‌جایش در گزارش بنویس که لینک منو کجا باید اضافه شود.
- RTL: `ps-`/`me-`؛ رنگ از توکن؛ هیچ `style={{}}`.
- تاریخ تقویمی از `toISOString()` **نمی‌گذرد**.

`test:` host (`PORT=4100 ETEBAR_KYC_PROVIDER=mock pnpm dev:etebar`؛ بعد از کارت ۰۶ یک رکورد `PENDING` هست)
```bash
cd /home/tech01/projects/atlas-platform/.claude/worktrees/etb-m6
pnpm --filter @atlas/etebar typecheck
# با نشست مدیر (saeed@aatilis.ir / 123456، provider «password») — الگوی Client در scripts/e2e-phase-a/lib.mjs
curl -s -b /tmp/c07 localhost:4100/api/personnel/registration-approvals | head -c 300
ID=$(docker exec atlas-postgres-dev psql -U atlas -d etebar_db -Atc "select id from \"Personnel\" where \"registrationApprovalStatus\"='PENDING' limit 1")
curl -s -b /tmp/c07 -o /dev/null -w 'patch %{http_code}\n' -X PATCH "localhost:4100/api/personnel/registration-approvals/$ID" -H 'content-type: application/json' -d '{"action":"APPROVE"}'
docker exec atlas-postgres-dev psql -U atlas -d etebar_db -Atc "select \"registrationApprovalStatus\" from \"Personnel\" where id='$ID'"
```

`pass:` `GET` با نشست مدیر `200` و در JSON کد ملی رکورد `PENDING` دیده می‌شود؛ بی نشست `401`/`403`؛
`patch` ⇒ `200`؛ کوئری آخر `APPROVED` می‌دهد؛ و `POST /api/auth/identify` با موبایل همان فرد دیگر
`423` نمی‌دهد بلکه `200` با `"hasPassword":true`. typecheck صفر خطا.
