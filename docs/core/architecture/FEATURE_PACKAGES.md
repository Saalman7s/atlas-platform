# پکیج‌های ماژول (Feature Packages) — قرارداد لایه و ساختار

> **وضعیت:** تصمیم تثبیت‌شده (۱۴۰۵/۰۶/۲۲). اولین اجرا: مهاجرت شبک — [`../../shaback/PLAN.md`](../../shaback/PLAN.md).
> لایه‌ها تا فاز `B0` شبک روی دیسک وجود ندارند؛ تا آن زمان این سند «قرارداد» است، نه توصیف وضع موجود.

---

## ۱. سه لایه، یک جهت وابستگی

```
packages/core/*      زیرساخت و primitive    ui · auth · s3 · sms · persian-date · metronic-sync
      ▲
packages/features/*  ماژول محصولی           calendar · app-shell · mini-app · notifications · …
      ▲
packages/api/*       کلاینت تولیدی OpenAPI   api-shaback · …   (فقط apps import می‌کنند)
      ▲
apps/*               اپ‌ها — adapter را می‌سازند و به feature تزریق می‌کنند
```

| قاعده | چرا |
|---|---|
| `core` هرگز از `features` یا `api` import نمی‌کند | primitive نباید به محصول وابسته شود |
| `features` هرگز از `api/*` یا هر backend مشخص import نمی‌کند | همان پکیج باید با FastAPI شبک، route handler بازار و Nest کالاپیکس کار کند |
| `features` می‌تواند از `features` دیگر import کند، **بدون چرخه** | `app-shell` اسلات `notifications` را می‌گیرد ولی import نمی‌کند (بخش ۳) |
| هیچ پکیجی `@/*` اپ را import نمی‌کند | همان قاعدهٔ موجود `AGENTS.md` |
| اجرا: `dependency-cruiser` در `pnpm check:layers` (فاز B0 شبک) | قاعده‌ای که فقط در سند باشد، در سومین نشست موازی شکسته می‌شود |

---

## ۲. آناتومی یک پکیج ماژول

```
packages/features/<name>/
├── package.json            name: @atlas/<name> · main: ./src/index.ts · exports: ".", "./core"
├── README.md               ← صفحهٔ واحد: چه می‌کند، adapter، اسلات‌ها، مثال حداقلی
├── src/
│   ├── core/               بدون React/DOM: types · zod schema · منطق خالص · state machine
│   │   └── index.ts
│   ├── adapter.ts          interface <Name>Adapter — تنها مرز با دیتا
│   ├── provider.tsx        <<Name>Provider adapter labels capabilities>
│   ├── components/         UI پیش‌فرض روی @atlas/ui (Metronic)
│   ├── hooks/              useXxx — روی TanStack Query، کلید query با پیشوند "<name>"
│   ├── messages/fa.json    namespace = <name>
│   ├── messages/en.json
│   └── index.ts
├── contracts/*.json        دادهٔ ثابت مستقل از زبان (مثل مناسبت‌ها، ماتریس قابلیت) — قابل خواندن در هر زبانی (وب، اپ Expo، سرویس‌های غیر TS)
└── gallery/page.tsx        دموی مستقل با adapter ساختگی — اثبات «بدون شبک هم کار می‌کند»؛ اپ مصرف‌کننده آن را فقط در dev mount می‌کند
```

### `package.json` — شکل الزامی

```json
{
  "name": "@atlas/<name>",
  "private": true,
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "exports": { ".": "./src/index.ts", "./core": "./src/core/index.ts" },
  "peerDependencies": { "react": "19.x", "@tanstack/react-query": "5.x", "i18next": ">=26", "react-i18next": ">=17" },
  "dependencies": { "@atlas/ui": "workspace:*" }
}
```

> **چرا `main` روی سورس:** مصرف‌کنندهٔ این لایه فقط اپ‌های Next است که `transpilePackages` دارند
> (مثل `@atlas/ui`). اگر روزی سرویس Node خالی `./core` را خواست، **اول** build اضافه شود —
> تلهٔ ۳ در [`../playbook/NEW_APP.md`](../playbook/NEW_APP.md) (پنج کرش کالاپیکس از همین ریشه).
>
> **هر اپ مصرف‌کننده** باید سه جا را لمس کند: `package.json` (`workspace:*`)،
> `next.config.ts` → `transpilePackages`، و `tsconfig.json` → `paths`. نبودِ اولی را
> `turbo prune` بی‌صدا حذف می‌کند (`AGENTS.md` → «turbo prune only sees real dependencies»).

---

## ۳. قرارداد شخصی‌سازی — Adapter · Slot · Labels · Capabilities

هر نقطهٔ تفاوت بین اپ‌ها **فقط** از یکی از این چهار راه وارد پکیج می‌شود. پراپ پنجم ممنوع
است؛ اگر لازم شد، یعنی مرز پکیج غلط کشیده شده — در spec بحث شود.

| راه | برای | مثال (`@atlas/calendar`) |
|---|---|---|
| **Adapter** | هر خواندن/نوشتن داده | `listEvents(range, filters)` · `reschedule(id, start)` · `listOccasions()` |
| **Slot** | جایگزینی یا افزودن UI | `slots={{ eventItem, dayCellExtra, toolbarEnd }}` |
| **Labels** | متن | پیش‌فرض از `messages/fa.json`؛ اپ با `labels` یا bundle i18n override می‌کند |
| **Capabilities** | روشن/خاموش کردن رفتار | `capabilities={{ dragReschedule: true, occasions: true, views: ['month','week'] }}` |

```tsx
// apps/<app>/app/(protected)/calendar/page.tsx
<CalendarProvider adapter={calendarAdapter} capabilities={{ dragReschedule: true }}>
  <EventCalendar slots={{ toolbarEnd: <ManageOccasionsButton /> }} />
</CalendarProvider>

// apps/<app>/lib/adapters/calendar.ts — تنها جایی که backend دیده می‌شود
export const calendarAdapter: CalendarAdapter = {
  listEvents: (range, f) => sdk.listPosts({ query: { scheduled_from: range.from, … } }).then(mapPostToEvent),
  reschedule: (id, start) => sdk.schedulePost({ path: { id }, body: { scheduled_at: start } }),
}
```

**قاعدهٔ adapter:** امضاها با تایپ‌های `src/core` پکیج نوشته می‌شوند، نه تایپ backend.
نگاشت (`mapPostToEvent`) در اپ است. خطا: adapter `throw` می‌کند؛ پکیج toast/rollback را
خودش مدیریت می‌کند (الگوی optimistic فعلی تقویم شبک).

### i18n

پکیج `messages` را export می‌کند؛ اپ در `providers/i18n-provider.tsx` (module scope، الگوی
`apps/etebar/providers/i18n-provider.tsx`) ثبت می‌کند:

```ts
import { messages as calendarMessages } from '@atlas/calendar'
i18n.addResourceBundle('fa', 'calendar', calendarMessages.fa, true, false)
```

داخل پکیج: `useTranslation('calendar')`. نسخهٔ i18next/react-i18next اپ **باید** با peer بخواند —
یک major عقب یعنی Context دیده نمی‌شود و متن بی‌صدا انگلیسی می‌شود
([`../ROADMAP.md`](../ROADMAP.md) اولویت ۱).

---

## ۴. کِی چیزی پکیج ماژول می‌شود

معیار سه‌گانهٔ [`../playbook/MIGRATE_EXISTING.md`](../playbook/MIGRATE_EXISTING.md) §۵ پابرجاست، با
یک تعدیل صریح که کاربر برای شبک خواست: **ماژول‌های برجستهٔ شبک حتی بدون مصرف‌کنندهٔ دوم
قطعی، پکیج می‌شوند** — ولی:

1. در سؤال ابتدای فاز، مصرف‌کنندهٔ دوم **نامزد** نام برده می‌شود (مثلاً `mizban` برای تقویم).
2. اگر نامزد تأیید نشد، `package.json` فیلد `"atlas": { "stability": "experimental" }` می‌گیرد
   و `gallery/` تنها اثبات عمومی‌بودن است.
3. تا مصرف‌کنندهٔ دوم واقعی نیامده، API پکیج breaking change آزاد دارد؛ بعد از آن نه.

**چه چیزی پکیج نمی‌شود:** منطق مختص یک backend (نگاشت enum پلتفرم‌ها، URLها)، صفحه‌های
کامل مدیریتی که فقط ترکیب چند پکیج‌اند، و placeholderها.

---

## ۵. محدودیت‌هایی که از تصمیم موبایل می‌آید

اپ موبایل **Expo / React Native** است ([`MOBILE.md`](./MOBILE.md)، ۱۴۰۵/۰۷/۱۸ — جایگزین Kotlin).
پس کد TS پکیج‌ها **مستقیم** در موبایل اجرا می‌شود، به شرط این‌که لایه‌ها جدا بمانند:

| لایهٔ پکیج | در موبایل |
|---|---|
| `src/core` (headless) و adapter | **همان کد**. پس `src/core` هیچ DOM، `window` یا `next/*` ندارد. این قاعده از این به بعد اجباری است |
| `src/react` (UI بر پایهٔ Metronic/DOM) | استفاده نمی‌شود. در صورت نیاز، `src/native` در کنارش با React Native ساخته می‌شود |
| `src/messages/*.json` | مستقیم |
| `contracts/*.json` | مستقیم |
| توکن‌های طراحی `packages/core/ui/tokens/tokens.json` (فاز بعدی) | تم NativeWind |

> دادهٔ ثابت داخل فایل `.ts` (مثل `lib/iranian-occasions-data.ts` شبک) هنگام استخراج **باید** به
> `contracts/*.json` منتقل شود و TS فقط آن را import کند.

---

## ۶. تعریف «پکیج تمام شد»

- [ ] `gallery/` با adapter ساختگی در اپ مصرف‌کنندهٔ اول زیر مسیر dev باز می‌شود و همهٔ capabilityها را نشان می‌دهد
- [ ] اپ مصرف‌کنندهٔ اول دیگر هیچ کپی محلی از کد استخراج‌شده ندارد (`git grep` نام کامپوننت‌ها → فقط import از `@atlas/<name>`)
- [ ] `pnpm check:layers` و `pnpm --filter @atlas/<name> typecheck` سبز
- [ ] `README.md` پکیج: adapter کامل + جدول slot/capability + مثال ۱۵ خطی
- [ ] رفتار صفحه در اپ مصرف‌کننده با قبل از استخراج یکی است — تست Playwright همان مسیر (فاز A7 شبک) سبز

---

**مراجع بیرونی:** تفکیک `packages/features` · `packages/ui` · `packages/platform/atoms` در
[cal.com](https://deepwiki.com/calcom/cal.com) الگوی نزدیک این لایه‌بندی است.

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۶/۲۲
