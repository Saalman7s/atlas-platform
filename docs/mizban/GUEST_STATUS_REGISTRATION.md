# ثبت‌نام آنلاین میهمان + وضعیت‌های میهمان (Person Status) — میزبان

## Context
در حال حاضر میزبان فقط «پذیرش حضوری» دارد: اپراتور RECEPTION کد ملی را اسکن می‌کند و بلافاصله گروه/سرپرست/عضو ساخته می‌شود. نیاز جدید این است که میهمان بتواند از قبل، بیرون از داشبورد (بدون لاگین)، از طریق یک فرم عمومی «ثبت‌نام» کند؛ سپس در روز حضور، پرسنل پذیرش با تایید اطلاعاتِ از‌قبل واردشده، او را «پذیرش» کند. این نیازمند یک وضعیت (status) روی `Person` است که چرخه‌ی زندگی میهمان را از ثبت‌نام تا خروج ردیابی کند، به‌علاوه یک دراپ‌دان عملیات در جدول میهمانان، فیلتر وضعیت، آمار وضعیت در داشبورد، انتقال خودکار به «انصراف از حضور» هنگام بسته‌شدن دوره، امکان ویرایش میهمان، و خروج کامل/تکی از صفحه‌ی جزئیات گروه.

تصمیمات تاییدشده با کاربر:
- مسیر فرم ثبت‌نام عمومی: `/register/[tenantSlug]` (نیاز به فیلد `slug` روی `Tenant`).
- فرم ثبت‌نام مثل پذیرش: سرپرست + اعضای گروه (بدون خودرو در MVP).
- انتقال به «انصراف از حضور» هنگام **بستن دستی دوره** انجام می‌شود (نه cron جدید) — با هوک‌کردن `closeEvent`/`activateEvent` موجود در `event-service.ts`.

---

## 1. Prisma Schema (`packages/core/database/prisma/mizban/schema.prisma`)

```prisma
enum PersonStatus {
  REGISTERED   // ثبت‌نام آنلاین، هنوز پذیرش نشده
  ADMITTED     // پذیرفته‌شده (حالت فعلی/پیش‌فرض پذیرش حضوری)
  EXITED       // خروج دستی از مجموعه
  NO_SHOW      // ثبت‌نام کرد ولی پذیرش نشد و دوره بسته شد
}

model Tenant {
  ...
  slug String @unique
}

model Person {
  ...
  status   PersonStatus @default(ADMITTED)
  exitedAt DateTime?
  @@index([tenantId, eventId, status])
}
```

طبق `docs/etebar/DATABASE_MIGRATIONS.md`: schema اصلی ویرایش شود، سپس `cp` به `apps/mizban/prisma/schema.prisma`، و یک migration idempotent دستی در `packages/core/database/prisma/mizban/migrations/<ts>_add_person_status_and_tenant_slug/migration.sql` نوشته شود (الگوی `CREATE TYPE ... EXCEPTION WHEN duplicate_object`, `ADD COLUMN IF NOT EXISTS`, backfill برای `slug` روی Tenant های موجود با `lower(regexp_replace(id,...))` و سپس `SET NOT NULL` + `UNIQUE INDEX`). بعد `pnpm --filter @atlas/database db:generate:mizban` (یا معادل) و ری‌استارت.

---

## 2. سرویس‌ها و منطق دامنه

### `lib/services/group-service.ts`
- `createGroupWithSupervisor(...)`: پارامتر اختیاری `status: PersonStatus = 'ADMITTED'` اضافه شود؛ فرم ثبت‌نام عمومی آن را `REGISTERED` می‌فرستد.
- `addMemberToGroup(...)`: مشابه، `status` را از سرپرست گروه به ارث می‌برد (یا پارامتر جدا).
- تابع جدید `findLatestPersonAcrossEvents(tenantId, nationalCode)`: آخرین رکورد Person با همان `nationalCode` در هر دوره‌ای از همان tenant (`orderBy createdAt desc`, `take 1`) — فقط برای **پیش‌پرکردن فرم**، نه یکتایی (یکتایی فقط per-event طبق BR-02 باقی می‌ماند).
- تابع جدید `admitGroup(tenantId, eventId, groupId, updates?)`: تراکنش که وضعیت سرپرست + همه‌ی اعضای گروه با status=REGISTERED را به ADMITTED تبدیل می‌کند؛ در صورت وجود `updates` (فیلدهای ویرایش‌شده‌ی سرپرست هنگام تایید)، همان‌جا Person سرپرست را هم آپدیت می‌کند.
- تابع جدید `exitPerson(tenantId, eventId, personId)` و `exitGroup(tenantId, eventId, groupId)`: `status=EXITED, exitedAt=now()` برای رکوردهای ADMITTED.
- تابع جدید `updatePerson(tenantId, eventId, personId, data)` برای ویرایش میهمان.

### `lib/services/event-service.ts`
- `closeEvent` و شاخه‌ی بستن دوره‌ی قبلی در `activateEvent`: بعد از تغییر status دوره به CLOSED، در همان تراکنش:
  `db.person.updateMany({ where: { tenantId, eventId: closedId, status: 'REGISTERED' }, data: { status: 'NO_SHOW' } })`.

### `lib/services/stats-service.ts`
- `getEventStats`: افزودن `db.person.groupBy({ by: ['status'], where: {tenantId, eventId}, _count: true })` → خروجی `registeredCount, admittedCount, exitedCount, noShowCount`.
- `listPersons`: پارامتر اختیاری `status?: PersonStatus` به `where` اضافه شود (برای فیلتر جدول میهمانان).

### `lib/constants/person.ts`
- افزودن `personStatusLabels` و `personStatusVariants` (الگوی دقیقاً مثل `lib/constants/event.ts` → `eventStatusLabels/Variants`):
  - REGISTERED: «ثبت‌نام شده» → `info`
  - ADMITTED: «پذیرفته‌شده» → `success`
  - EXITED: «خارج شده» → `secondary`
  - NO_SHOW: «انصراف از حضور» → `destructive`

### کامپوننت جدید `components/common/person-status-badge.tsx`
دقیقاً الگوی `app/dashboard/events/_components/event-status-badge.tsx`.

---

## 3. فرم ثبت‌نام عمومی (خارج از داشبورد)

- **مسیر**: `app/register/[tenantSlug]/page.tsx` + `app/register/[tenantSlug]/layout.tsx` سبک (بدون `requireAuth`، بدون سایدبار داشبورد — چیدمانِ کارت وسط صفحه شبیه `app/login/page.tsx`).
- بدون auth: مستقیماً `db.tenant.findUnique({where:{slug}})` سپس `getActiveEvent(tenant.id)`. اگر tenant یا دوره‌ی ACTIVE نبود → پیام «در حال حاضر ثبت‌نام فعال نیست».
- کامپوننت کلاینت `RegisterPanel` — کپی/آداپته از `reception-panel.tsx` + `supervisor-form.tsx` + `member-form.tsx` (بدون بخش خودرو، بدون `enableCameraScan` اجباری چون بارکدخوان لزوماً نیست ولی می‌تواند اختیاری بماند اگر تنظیمات فعال است).
- API عمومی جدید (بدون auth، rate-limit ساده با بررسی دوره‌ی فعال کافی است):
  - `app/api/public/register/[tenantSlug]/lookup/route.ts` (POST): کد ملی را می‌گیرد؛ اگر در دوره‌ی جاری همان tenant از قبل REGISTERED/ADMITTED باشد → پیام تکراری برمی‌گرداند؛ وگرنه `findLatestPersonAcrossEvents` را صدا می‌زند تا فیلدهای فرم پیش‌پر شوند.
  - `app/api/public/register/[tenantSlug]/route.ts` (POST): با اسکیمای zod مشابه `createGroupSchema` + آرایه‌ی اعضا؛ `createGroupWithSupervisor(..., status: 'REGISTERED')` سپس حلقه‌ی `addMemberToGroup(..., status:'REGISTERED')`؛ `createdById` چون FK واقعی ندارد (فیلد ساده‌ی String)، مقدار ثابت `'public-registration'` استفاده می‌شود.
- پیام موفقیت: «ثبت‌نام شما ثبت شد؛ لطفاً هنگام حضور کد ملی خود را ارائه دهید.»

---

## 4. صفحه‌ی پذیرش — تایید و پذیرش REGISTERED

- `app/api/reception/lookup/route.ts` / `findGroupByNationalCode`: بدون تغییرِ ساختاری؛ اما وقتی گروهی در دوره‌ی جاری پیدا نشد، سرویس جدید `findLatestPersonAcrossEvents` صدا زده شود و در پاسخ به‌عنوان `prefill` برگردد.
- `reception-panel.tsx` / `supervisor-form.tsx`: اگر `prefill` برگشت، `defaultValues` فرم سرپرست از آن پر شود (کاربر می‌تواند ویرایش کند)، رکورد Person تازه در دوره‌ی جاری با status=ADMITTED ساخته می‌شود (بدون تغییر در الگوی یکتایی per-event).
- `existing-group-card.tsx`: اگر `supervisor.status === 'REGISTERED'`، به‌جای نمای فعلی، یک بنر «این میهمان ثبت‌نام آنلاین انجام داده؛ اطلاعات را بررسی و پذیرش کنید» + فرم قابل‌ویرایش (کامپوننت جدید `admit-group-form.tsx`، همان فیلدهای `supervisor-form.tsx` ولی defaultValues = داده‌ی موجود) با دکمه‌ی «تایید و پذیرش». Submit → `PATCH /api/reception/groups/[id]/admit` → `admitGroup(...)` (سرپرست + همه‌ی اعضای REGISTERED گروه به ADMITTED تبدیل می‌شوند) → بعد از موفقیت، نمای عادی `ExistingGroupCard` (صدور کارت و ...) نمایش داده شود.

---

## 5. جدول میهمانان (`app/dashboard/guests/_components/persons-table.tsx`)

- ستون جدید «وضعیت» با `PersonStatusBadge`.
- فیلتر وضعیت: `ListToolbar` از قبل `filters: FilterGroup[]` و `activeFilters`/`onFilterChange` را پشتیبانی می‌کند (نمونه در `components/common/list-toolbar.tsx`؛ فقط باید `filters=[{key:'status', label:'وضعیت', options: Object.entries(personStatusLabels).map(...)}]` پاس داده شود) — نیازی به ساخت کامپوننت فیلتر جدید نیست، فقط state آن به `usePersonsList` و `app/api/dashboard/persons/route.ts` و `listPersons` وصل شود.
- ستون آخر «عملیات»: طبق الگوی یافت‌شده در `vendor/metronic/metronic-tailwind-react-concepts/app/store-inventory/tables/product-list.tsx` (ستون `id:'actions'` با `DropdownMenu`/`DropdownMenuTrigger`/`DropdownMenuContent`/`DropdownMenuItem` از `@/components/ui/dropdown-menu`، آیکون `MoreVertical` از `lucide-react`؛ کامپوننت DropdownMenu از قبل در `apps/mizban/components/ui/dropdown-menu.tsx` موجود است). آیتم‌ها بسته به status ردیف:
  - «پذیرش» (فقط اگر `status===REGISTERED` و `isSupervisor`) → باز کردن `AdmitGroupDialog` (Dialog که همان فرم بخش ۴ را نشان می‌دهد، بدون نیاز رفتن به صفحه‌ی پذیرش).
  - «ویرایش» → باز کردن Sheet ویرایش (بخش ۷).
  - «خروج» (فقط اگر `status===ADMITTED`) → `AlertDialog` تایید → `PATCH /api/reception/persons/[id]/exit`.
  - «مشاهده‌ی گروه» → لینک به `/dashboard/guests/groups/[groupId]`.

---

## 6. داشبورد (`app/dashboard/overview/_components/dashboard-stats.tsx` + `app/api/dashboard/stats/route.ts`)

- خروجی `getEventStats` را با `registeredCount/admittedCount/exitedCount/noShowCount` گسترش بده (بخش ۲).
- یک `StatCard` یا بلوک جدید «میهمانان بر اساس وضعیت» با ۴ عدد/بج، هم‌راستا با کارت‌های موجود (گروه بر اساس جنسیت/امانات و ...).

---

## 7. ویرایش میهمان از صفحه‌ی جزئیات گروه

طبق راهنمای `docs/core/AGENT_TEMPLATE.md` فرم ویرایش باید **Sheet** (`side="left"`) باشد؛ الگوی داده/mutation از ویرایش پرسنل اعتبار (`apps/etebar/hooks/use-personnel.ts` → `usePatchPersonnel`) اقتباس می‌شود ولی چون Person در میزبان فیلدهای کمی دارد (بدون تب شغلی/مالی)، یک فرم یک‌تکه (نه ویرایش فیلد-به-فیلد) کافی است:
- کامپوننت جدید `guest-edit-sheet.tsx` در `app/dashboard/guests/groups/[id]/_components/` — react-hook-form + zod (schema مشترک با `createGroupSchema`/`addMemberSchema`، به‌صورت `updatePersonSchema` در `lib/validations/reception.ts`).
- Hook جدید `usePatchPerson()` در `hooks/use-reception.ts` → `PATCH /api/reception/persons/[id]/route.ts` → `updatePerson(...)`، با `invalidateQueries` روی کوئری‌های گروه/میهمانان.
- دکمه‌ی «ویرایش» کنار سرپرست (`group-supervisor-card.tsx`) و هر ردیف عضو (`group-members-table.tsx`) این Sheet را باز می‌کند.

---

## 8. خروج گروه/فرد از صفحه‌ی جزئیات گروه

- `app/dashboard/guests/groups/[id]/page.tsx`: دکمه‌ی «خروج کامل گروه» در `ToolbarActions` (AlertDialog تایید) → `PATCH /api/reception/groups/[id]/exit` → `exitGroup(...)`.
- `group-supervisor-card.tsx` و هر ردیف در `group-members-table.tsx`: دکمه‌ی «خروج» تکی (فقط اگر status ADMITTED) → `PATCH /api/reception/persons/[id]/exit` → `exitPerson(...)`.

---

## 9. مستندسازی

پس از پیاده‌سازی، `docs/mizban/PROJECT_CONTEXT.md` به‌روزرسانی شود:
- بخش ۶ (مدل داده): افزودن `enum PersonStatus`، فیلدهای `status`/`exitedAt` روی `Person`، فیلد `slug` روی `Tenant`.
- بخش ۳ (فرآیندها): بخش جدید ۳.۰ «ثبت‌نام آنلاین (Pre-Registration)» با دیاگرام مشابه بخش‌های موجود.
- بخش ۵ (قواعد کسب‌وکار): قاعده‌ی جدید BR-11 برای چرخه‌ی وضعیت (`REGISTERED → ADMITTED → EXITED`, `REGISTERED → NO_SHOW` هنگام بسته‌شدن دوره) و BR-12 برای مسیر عمومی `/register/[tenantSlug]`.
- بخش ۲ (ماژول‌ها): افزودن ردیف «ثبت‌نام آنلاین» به جدول ماژول‌ها.

---

## فایل‌های کلیدی (نه فهرست کامل)
- Schema: `packages/core/database/prisma/mizban/schema.prisma` + migration جدید + sync به `apps/mizban/prisma/schema.prisma`
- `apps/mizban/lib/services/{group,event,stats}-service.ts`
- `apps/mizban/lib/constants/person.ts`, `apps/mizban/lib/validations/reception.ts`
- `apps/mizban/app/register/[tenantSlug]/{page,layout}.tsx` + `_components/register-panel.tsx` (آداپته از reception)
- `apps/mizban/app/api/public/register/[tenantSlug]/{route.ts,lookup/route.ts}`
- `apps/mizban/app/api/reception/groups/[id]/{admit,exit}/route.ts`, `apps/mizban/app/api/reception/persons/[id]/{route.ts,exit/route.ts}`
- `apps/mizban/app/dashboard/reception/_components/{existing-group-card.tsx, admit-group-form.tsx}`
- `apps/mizban/app/dashboard/guests/_components/persons-table.tsx`
- `apps/mizban/app/dashboard/guests/groups/[id]/{page.tsx,_components/*}`
- `apps/mizban/app/dashboard/overview/_components/dashboard-stats.tsx`, `apps/mizban/app/api/dashboard/stats/route.ts`
- `docs/mizban/PROJECT_CONTEXT.md`

## Verification
- `cd apps/mizban && npx tsc --noEmit` و `pnpm lint` پاک باشند.
- سناریوی دستی end-to-end با dev server میزبان: (۱) ثبت‌نام عمومی از `/register/<slug>` → رکورد REGISTERED در دیتابیس. (۲) پذیرش با همان کد ملی از صفحه‌ی پذیرش → تبدیل به ADMITTED + صدور کارت طبق فرآیند فعلی. (۳) بستن دستی دوره از صفحه‌ی رویدادها → بررسی که میهمانان REGISTERED باقی‌مانده NO_SHOW شده‌اند. (۴) خروج تکی و خروج کامل گروه از صفحه‌ی جزئیات گروه. (۵) فیلتر وضعیت + دراپ‌دان عملیات در جدول میهمانان. (۶) ویرایش میهمان از Sheet. (۷) آمار وضعیت در داشبورد.