# تردد ورود/خروج موقت + هشدار وعده‌ی غذایی + خروج کامل — میزبان

## Context
طبق `PROJECT_CONTEXT.md` §3.2 و BR-05، تردد فعلی **فقط ورود** ثبت می‌کند («خروج لازم نیست»؛ ورود تکراری مجاز و بی‌خطاست). این سند برای رفع این محدودیت و افزودن سه قابلیت جدید به ماژول تردد (Gate) است:

1. **خروج موقت** (میهمان می‌خواهد از مسجد/مجموعه بیرون برود ولی برمی‌گردد) — هنگام ثبت خروج، اپراتور/سیستم می‌پرسد «چند ساعت دیگر برمی‌گردی؟» و سیستم هشدار غیرمسدودکننده می‌دهد که آیا به وعده‌ی غذایی بعدی (صبحانه/ناهار/شام — بازه‌ی هرکدام **per-دوره** در تنظیمات قابل تغییر) می‌رسد یا نه.
2. **خروج کامل** — از همان دیالوگ ثبت خروج (نه فقط از صفحه‌ی جزئیات گروه) امکان خروج کامل هم برای همان فرد، هم کل گروه، هم چند نفر خاصِ انتخابی از گروه؛ کارت تردد در این حالت باید تحویل داده شده و باطل شود (دیگر ورود مجدد با آن شماره ممکن نباشد).
3. **آمار لحظه‌ای** — تعداد حاضرین در محل اسکان (real-time occupancy) و **تعداد لازم برای وعده‌ی غذایی** تفکیک‌شده به تفکیک جنسیت (خانم/آقا)، برای برنامه‌ریزی آشپزخانه.

این سند مکمل `PROJECT_CONTEXT.md` است؛ در صورت تناقض، `PROJECT_CONTEXT.md` مرجع نهایی می‌ماند تا §9 همین سند آن را به‌روزرسانی کند.

### وضعیت فعلی (قبل از این تسک) — بررسی‌شده در کد
- `EntryLog` فقط ورود دارد؛ فیلد جهت (IN/OUT) ندارد. `lib/services/entry-service.ts#registerEntry` هر اسکن را یک ورود جدید می‌سازد.
- `PersonStatus` (`REGISTERED/ADMITTED/EXITED/NO_SHOW`) و **خروج کامل تک‌طرفه** از قبل پیاده‌سازی شده‌اند (`docs/mizban/GUEST_STATUS_REGISTRATION.md`): `exitPerson`/`exitGroup` در `lib/services/group-service.ts` وضعیت را `EXITED` می‌کنند اما **کارت را آزاد/باطل نمی‌کنند** — این یک نقص است که این تسک باید رفع کند (کارت باید هنگام خروج کامل «تحویل‌شده» علامت بخورد وگرنه همچنان `ASSIGNED` می‌ماند و می‌تواند در Gate اسکن شود).
- خروج کامل فقط برای **کل گروه** یا **یک نفر** پیاده‌سازی شده (`exitGroup`/`exitPerson`)؛ خروج **چند نفر خاص از گروه** وجود ندارد.
- `Event` هیچ فیلد زمان‌بندی وعده‌ی غذایی ندارد.
- زیر ۱۰ سال (`AgeGroup.UNDER_10`) کارت ندارند و هرگز مستقیم در Gate اسکن نمی‌شوند (طبق BR-03) — بنابراین حضور/غیاب آن‌ها را نمی‌توان مستقیم از `EntryLog` استخراج کرد؛ باید از وضعیت سرپرست مشتق شود (بخش ۳).

---

## 1. Prisma Schema (`packages/core/database/prisma/mizban/schema.prisma`)

```prisma
enum EntryDirection {
  IN
  OUT
}

enum ExitType {
  TEMPORARY   // خروج موقت (قصد بازگشت دارد)
  FULL        // خروج کامل (کارت تحویل داده می‌شود)
}

enum PresenceStatus {
  NOT_ENTERED   // هنوز اولین ورود را در Gate ثبت نکرده
  INSIDE        // داخل محل اسکان
  TEMP_OUT      // خروج موقت زده، هنوز برنگشته
}

enum CardStatus {
  ASSIGNED
  LOST
  RETURNED      // NEW — هنگام خروج کامل؛ دیگر برای ورود در Gate معتبر نیست
}

model TenantSettings {
  ...
  // پیش‌فرض بازه‌ی وعده‌های غذایی (برای پیش‌پرکردن فرم دوره‌ی جدید — دقیقاً الگوی defaultCardStart/defaultCardCount)
  defaultBreakfastStart String @default("06:00") // "HH:mm"
  defaultBreakfastEnd   String @default("08:00")
  defaultLunchStart     String @default("12:00")
  defaultLunchEnd       String @default("14:00")
  defaultDinnerStart    String @default("19:00")
  defaultDinnerEnd      String @default("21:00")
}

model Event {
  ...
  // زمان‌بندی وعده‌ها per-دوره (BR-15) — رشته‌ی "HH:mm"، نه DateTime، چون فقط ساعتِ روزانه‌ی تکرارشونده لازم است نه تاریخ
  breakfastStart String @default("06:00")
  breakfastEnd   String @default("08:00")
  lunchStart     String @default("12:00")
  lunchEnd       String @default("14:00")
  dinnerStart    String @default("19:00")
  dinnerEnd      String @default("21:00")
}

model Person {
  ...
  presenceStatus   PresenceStatus @default(NOT_ENTERED)
  expectedReturnAt DateTime?      // فقط وقتی presenceStatus=TEMP_OUT معنا دارد؛ در ورود بعدی پاک می‌شود

  @@index([tenantId, eventId, status, presenceStatus])
}

model Card {
  ...
  returnedAt DateTime? // NEW — زمان خروج کامل/تحویل کارت (status می‌شود RETURNED)
}

model EntryLog {
  ...
  direction         EntryDirection @default(IN) // رکوردهای قدیمی همه IN هستند (backward-compatible)
  exitType          ExitType?      // فقط برای direction=OUT
  expectedReturnAt  DateTime?      // اسنپ‌شات وقت ثبت (حتی اگر بعداً Person.expectedReturnAt پاک شود، تاریخچه می‌ماند)

  @@index([tenantId, eventId, direction, enteredAt])
}
```

> طبق `docs/etebar/DATABASE_MIGRATIONS.md`: schema اصلی ویرایش، `cp` به `apps/mizban/prisma/schema.prisma`، migration idempotent دستی (`CREATE TYPE ... EXCEPTION WHEN duplicate_object`، `ADD COLUMN IF NOT EXISTS` با مقدار پیش‌فرض برای رکوردهای موجود، `ALTER TYPE ... ADD VALUE IF NOT EXISTS 'RETURNED'` برای `CardStatus`). سپس `pnpm --filter @atlas/database db:generate:mizban`.

---

## 2. منطق دامنه — تشخیص جهت تردد + وعده‌ها

### `lib/services/meal-service.ts` (جدید)
منبع واحد منطق «آیا فرد به وعده می‌رسد؟» — هم برای هشدار لحظه‌ی خروج، هم برای گزارش تعداد غذا استفاده می‌شود.

- `parseHHMM(time: string, onDate: Date): Date` — ترکیب رشته‌ی "HH:mm" با یک تاریخ مشخص.
- `getMealWindows(event): {meal: 'BREAKFAST'|'LUNCH'|'DINNER', start: string, end: string}[]` — از فیلدهای `event.breakfastStart/...` می‌خواند.
- `getMissedMeals(event, from: Date, to: Date): {meal, windowStart: Date, windowEnd: Date}[]` — برای هر روزِ بین `from` و `to` (شامل چندروزه، چون خروج ممکن است بیش از یک روز طول بکشد)، هر سه وعده را می‌سازد و هر واحدی که `windowEnd` آن در بازه‌ی `[from, to)` باشد را به‌عنوان «از دست‌رفته» برمی‌گرداند (یعنی وعده تمام می‌شود قبل از اینکه فرد برگردد).
- `willMissAnyMeal(event, from, to): boolean` — shortcut روی تابع بالا، برای UI هشدار.

### `lib/services/entry-service.ts` (بازنویسی/گسترش)
- `scanCard(tenantId, eventId, cardNumber)` — **بدون side-effect**؛ کارت+فرد را پیدا می‌کند و بر اساس `person.presenceStatus` تصمیم می‌گیرد اسکن بعدی باید `ENTRY` باشد یا `EXIT_CHOICE` (وقتی `INSIDE`). خروجی: `{ action: 'ENTRY' }` یا `{ action: 'EXIT_CHOICE', person, group }`. این تابع جدید جایگزین صدا زدن مستقیم `registerEntry` از UI می‌شود.
- `registerEntry(...)` (موجود؛ گسترش): بعد از ساخت `EntryLog(direction=IN)`، اگر `card.personId` موجود بود، `person.presenceStatus` را `INSIDE` و `expectedReturnAt` را `null` کند (تراکنش). اگر `person.ageGroup===UNDER_10` نبود (یعنی خودش کارت دارد) و او سرپرست گروه است، همه‌ی اعضای **بدون کارت** همان گروه (`UNDER_10` یا کارت‌نشده) هم `INSIDE` شوند (فرض: بچه‌ها همراه سرپرست تردد می‌کنند — بخش ۳).
- `registerTemporaryExit(tenantId, eventId, operatorId, cardNumber, hoursUntilReturn: number)` — کارت را پیدا می‌کند (باید `ASSIGNED` باشد)، `expectedReturnAt = now + hoursUntilReturn` می‌سازد، `EntryLog(direction=OUT, exitType=TEMPORARY, expectedReturnAt)` می‌سازد، `person.presenceStatus=TEMP_OUT` + `expectedReturnAt` ست می‌شود (+ همان propagation به اعضای بی‌کارت گروه). خروجی شامل `missedMeals` (از `meal-service`) برای نمایش هشدار در UI.
- `registerFullExitFromGate(tenantId, eventId, operatorId, cardNumber, scope: 'PERSON'|'GROUP'|'MEMBERS', memberPersonIds?)` — یک `EntryLog(direction=OUT, exitType=FULL)` برای فرد اسکن‌شده می‌سازد (رد امنیتی/تردد) سپس بسته به `scope`، `exitPerson`/`exitGroup`/تابع جدید `exitGroupMembers` (بخش ۳) را صدا می‌زند.

### `lib/services/group-service.ts` (گسترش)
- `exitPerson`/`exitGroup` (موجود): بعد از `status=EXITED`، اگر فرد `card` داشت آن را `status=RETURNED, returnedAt=now(), personId=null` کند (آزادسازی هم برای ممیزی هم چون دیگر `registerEntry`/`scanCard` با فیلتر `status=ASSIGNED` آن را قبول نمی‌کند — امنیت: کارتِ فرد خارج‌شده دیگر قابل استفاده نیست).
- تابع جدید `exitGroupMembers(tenantId, eventId, groupId, personIds: string[])` — دقیقاً مثل `exitGroup` ولی `where: { id: { in: personIds } }` به‌جای کل گروه؛ اگر `supervisorId` جزو لیست بود، کل گروه هم منطقاً باید همراه او خارج شود؟ **نه** — تصمیم: سرپرست می‌تواند به‌تنهایی هم خارج شود (گروه‌های چندنفره ممکن است سرپرست زودتر برود)؛ محدودیتی اعمال نمی‌شود، فقط UI هشدار نمایشی می‌دهد که «سرپرست انتخاب شده؛ آیا مطمئنید؟».

---

## 3. زیر ۱۰ سال و افراد بدون کارت — قاعده‌ی حضور مشتق‌شده
چون `AgeGroup.UNDER_10` کارت نمی‌گیرد و مستقیماً در Gate اسکن نمی‌شود، `presenceStatus` آن‌ها **مستقل به‌روزرسانی نمی‌شود** بلکه در همان تراکنشِ ورود/خروجِ سرپرست، برای همه‌ی اعضای بدون کارت *همان گروه* هم‌زمان تغییر می‌کند (فرض عملیاتی: بچه با سرپرست تردد می‌کند). این یعنی:
- اگر عضوی از گروه (غیر سرپرست، بالای ۱۰ سال، با کارت خودش) مستقل وارد/خارج شود، فقط presence خودش تغییر می‌کند، نه بقیه‌ی گروه.
- این propagation فقط برای اعضای **بدون کارت** (`card === null`) اتفاق می‌افتد، نه برای هر کسی که کارت دارد ولی هنوز اسکن نشده.
- محدودیت شناخته‌شده (مستندشده، نه باگ): اگر بچه با یکی از اعضای دیگر (نه سرپرست) بیرون برود، سیستم این را تشخیص نمی‌دهد — طبق طراحی فعلی گیت (BR-05 قدیم) این سطح از دقت اصلاً هدف نبوده («برای مباحث امنیتی، نه کنترل دقیق حضور»).

---

## 4. API (Route Handlers)

| متد | مسیر | توضیح |
|-----|------|-------|
| `POST` | `app/api/gate/scan/route.ts` | body: `{cardNumber}` → `scanCard(...)`؛ بدون side-effect؛ خروجی `{action, person?, group?}` |
| `POST` | `app/api/gate/entries/route.ts` | (موجود) body: `{cardNumber}` → `registerEntry(...)` |
| `POST` | `app/api/gate/exits/route.ts` | (جدید) body: `{cardNumber, mode:'TEMPORARY', hoursUntilReturn}` → `registerTemporaryExit(...)`؛ یا `{cardNumber, mode:'FULL', scope, memberPersonIds?}` → `registerFullExitFromGate(...)` |
| `PATCH` | `app/api/reception/groups/[id]/exit-members/route.ts` | (جدید) body: `{personIds: string[]}` → `exitGroupMembers(...)` — برای استفاده‌ی مجدد هم از صفحه‌ی جزئیات گروه هم از گیت |

همه با RBAC `[Role.ADMIN, Role.GATE]` (گیت) یا الگوی موجود reception. شماره‌ی کارت/کد ملی همیشه در body، طبق گاردریل.

---

## 5. تنظیمات وعده‌های غذایی — UI

- `app/dashboard/settings/_components/settings-form.tsx`: افزودن ۶ فیلد ساعت (`<input type="time">` یا کامپوننت موجود مشابه — بررسی شود آیا کامپوننت time-picker در `apps/etebar/components/ui` هست؛ اگر نه، `<input type="time">` ساده با استایل موجود `Input` کافی است) برای `defaultBreakfastStart/End`, `defaultLunchStart/End`, `defaultDinnerStart/End`.
- `app/dashboard/events/_components/event-form-sheet.tsx`: همان ۶ فیلد ولی بدون `default` در نام، پیش‌مقداردهی از `TenantSettings` هنگام ساخت دوره‌ی جدید (دقیقاً الگوی `cardStart`/`cardCount`).

---

## 6. Gate UI — دیالوگ خروج

`app/dashboard/gate/_components/gate-panel.tsx` تغییر می‌کند:
1. Enter روی فیلد شماره کارت → `POST /api/gate/scan`.
2. اگر `action==='ENTRY'` → همان رفتار فعلی (`POST /api/gate/entries`، نمایش نام+گروه+زمان، پاک‌کردن فیلد و فوکوس مجدد) — بدون تغییر تجربه‌ی کاربری برای مسیر پرتکرار ورود.
3. اگر `action==='EXIT_CHOICE'` → کامپوننت جدید `gate-exit-dialog.tsx` (Dialog) باز می‌شود با نام فرد/گروه و دو حالت (Tabs یا RadioGroup):
   - **خروج موقت**: ورودی عدد ساعت (دکمه‌های پیش‌فرض ۱/۲/۳/۶/۱۲/۲۴ + امکان تایپ عدد دلخواه، zod `min(1).max(72)`) → دکمه‌ی «ثبت خروج موقت». بعد از submit، اگر پاسخ API `missedMeals` غیرخالی داشت، `Alert` هشدار (نه خطا؛ variant `warning`/`default`) نشان می‌دهد: «این فرد تا ساعت HH:mm برنمی‌گردد و به وعده‌ی [ناهار] (۱۲:۰۰–۱۴:۰۰) نمی‌رسد» — غیرمسدودکننده، فقط اطلاع‌رسانی، دیالوگ بعد از چند ثانیه/کلیک «متوجه شدم» بسته می‌شود.
   - **خروج کامل**: RadioGroup سه‌گزینه‌ای «فقط همین فرد» / «کل گروه» / «چند نفر خاص از گروه» (اگر گروه انتخاب شد، چک‌باکس‌لیست اعضا نمایش داده می‌شود — کپی الگوی `group-members-table.tsx` ساده‌شده) + `AlertDialog` تایید نهایی («کارت‌های این افراد باطل می‌شود؛ مطمئنید؟») → `POST /api/gate/exits` با `mode:'FULL'`.
4. بعد از هر دو مسیر، فیلد شماره کارت پاک و دوباره فوکوس می‌شود (اسکن پیوسته حفظ شود).

---

## 7. آمار لحظه‌ای + گزارش تعداد غذا

### `lib/services/stats-service.ts` (گسترش)
- `getEventStats`: افزودن `db.person.groupBy({by:['presenceStatus'], where:{tenantId,eventId,status:'ADMITTED'}, _count:true})` → `insideCount`, `tempOutCount`, `notEnteredCount`.
- تابع جدید `getMealCounts(tenantId, eventId)`:
  - همه‌ی `Person` با `status=ADMITTED` را با `gender`, `presenceStatus`, `expectedReturnAt` می‌خواند.
  - برای هر یک از ۳ وعده (از `event.breakfastStart/...`)، فرد را «حاضر در آن وعده» حساب می‌کند اگر: `presenceStatus==='INSIDE'` یا (`presenceStatus==='TEMP_OUT'` و `expectedReturnAt <= mealWindow.end`).
  - خروجی: `{ breakfast: {male, female, total}, lunch: {...}, dinner: {...} }` — با `meal-service#getMealWindows` برای ساخت بازه‌ها.

### UI
- کارت‌های جدید در `dashboard-stats.tsx`: «حاضر در محل اسکان» (تفکیک جنسیت) و «خروج موقت» (تعداد).
- بلوک/جدول جدید «تعداد وعده‌ی غذایی» (در همان صفحه‌ی داشبورد یا صفحه‌ی جدید `app/dashboard/meals/page.tsx` اگر فضای داشبورد شلوغ شد — تصمیم در زمان اجرا بر اساس حجم UI موجود) با سه ستون صبحانه/ناهار/شام × دو ردیف آقا/خانم + جمع کل.

---

## 8. قواعد کسب‌وکار جدید (افزوده به `PROJECT_CONTEXT.md` §5)

| # | قاعده |
|---|-------|
| BR-13 | تردد عادی رفت‌وبرگشتی است: هر اسکن کارت `ASSIGNED` بر اساس `presenceStatus` فعلی فرد خودکار به ورود یا خروج موقت تفسیر می‌شود؛ خروج موقت نیازمند ورودی «ساعت بازگشت تخمینی» است. |
| BR-14 | خروج کامل = پایان چرخه‌ی حضور فرد در دوره (`PersonStatus.EXITED`) + ابطال کارت (`CardStatus.RETURNED`)؛ کارت باطل‌شده دیگر برای ورود در Gate پذیرفته نمی‌شود. خروج کامل می‌تواند برای یک نفر، کل گروه، یا زیرمجموعه‌ی انتخابی از اعضای گروه انجام شود. |
| BR-15 | بازه‌ی سه وعده‌ی غذایی (صبحانه/ناهار/شام) **per-دوره** قابل تنظیم است (پیش‌فرض از تنظیمات مستأجر)؛ هشدار عدم‌رسیدن به وعده هنگام خروج موقت **غیرمسدودکننده** است (فقط اطلاع‌رسانی، مانع ثبت خروج نمی‌شود). |
| BR-16 | حضور اعضای بدون کارت (`UNDER_10`) از وضعیت حضور سرپرست همان گروه در لحظه‌ی اسکن مشتق و هم‌زمان به‌روزرسانی می‌شود؛ حضور مستقل آن‌ها ردیابی نمی‌شود. |

---

## 9. مستندسازی (بعد از پیاده‌سازی)

`docs/mizban/PROJECT_CONTEXT.md` باید به‌روزرسانی شود:
- **بخش ۳.۲ (تردد/Gate):** جایگزینی توضیح «فقط ورود ثبت می‌شود» با فرآیند جدید ورود/خروج موقت + خروج کامل + هشدار وعده.
- **بخش ۵ (BR):** افزودن BR-13..BR-16 (بالا)؛ ویرایش/لغو صریح BR-05 قدیم («فقط ورود») چون دیگر درست نیست.
- **بخش ۶ (مدل داده):** افزودن `enum EntryDirection/ExitType/PresenceStatus`، مقدار جدید `CardStatus.RETURNED`، فیلدهای `Event.breakfastStart/...`، `TenantSettings.defaultBreakfastStart/...`، `Person.presenceStatus/expectedReturnAt`، `Card.returnedAt`، `EntryLog.direction/exitType/expectedReturnAt`.
- **بخش ۷ (تنظیمات):** ذکر بازه‌ی وعده‌های غذایی per-tenant/per-event در کنار بازه‌ی کارت.

---

## فایل‌های کلیدی (نه فهرست کامل)
- Schema: `packages/core/database/prisma/mizban/schema.prisma` + migration جدید + sync به `apps/mizban/prisma/schema.prisma`
- `apps/mizban/lib/services/meal-service.ts` (جدید)
- `apps/mizban/lib/services/entry-service.ts` (`scanCard`, `registerTemporaryExit`, `registerFullExitFromGate`)
- `apps/mizban/lib/services/group-service.ts` (`exitGroupMembers` جدید؛ آزادسازی کارت در `exitPerson`/`exitGroup`)
- `apps/mizban/lib/services/stats-service.ts` (`getMealCounts`، فیلدهای presence در `getEventStats`)
- `apps/mizban/app/api/gate/{scan,entries,exits}/route.ts`
- `apps/mizban/app/api/reception/groups/[id]/exit-members/route.ts`
- `apps/mizban/app/dashboard/gate/_components/{gate-panel.tsx, gate-exit-dialog.tsx}`
- `apps/mizban/app/dashboard/settings/_components/settings-form.tsx`, `apps/mizban/app/dashboard/events/_components/event-form-sheet.tsx`
- `apps/mizban/app/dashboard/_components/dashboard-stats.tsx` (+ احتمالاً `app/dashboard/meals/page.tsx`)
- `docs/mizban/PROJECT_CONTEXT.md`

## Verification
- `cd apps/mizban && npx tsc --noEmit` و `pnpm lint` پاک باشند.
- سناریوی دستی end-to-end با dev server: (۱) تنظیم بازه‌ی ناهار روی دوره‌ی تست به بازه‌ی نزدیک به «الان». (۲) اسکن کارت یک سرپرست تازه‌صادرشده → ورود ثبت و `presenceStatus=INSIDE`. (۳) اسکن مجدد همان کارت → دیالوگ خروج باز شود؛ انتخاب «خروج موقت» با ساعتی که از پایان ناهار می‌گذرد → هشدار «به ناهار نمی‌رسد» نمایش داده شود؛ ثبت شود → `presenceStatus=TEMP_OUT`. (۴) اسکن مجدد همان کارت → به‌عنوان ورود تفسیر شود (نه خروج) و `presenceStatus=INSIDE` برگردد، `expectedReturnAt` پاک شود. (۵) اسکن یک کارت دیگر → انتخاب «خروج کامل» → «کل گروه» → همه‌ی اعضای گروه `EXITED` و کارت‌هایشان `RETURNED` شوند؛ اسکن مجدد هرکدام از آن کارت‌ها در Gate با خطای «نامعتبر» رد شود. (۶) داشبورد: کارت‌های حاضر/خروج موقت و گزارش تعداد وعده‌ی غذایی اعداد درست نشان دهند (شامل بچه‌های بدون کارت هم‌راستا با سرپرست‌شان).
