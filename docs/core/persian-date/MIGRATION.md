# Migration to `@atlas/persian-date` — survey of hand-rolled Jalali code

READ ONLY survey (ETB-M25-08). Scope: `apps/shaback`, `apps/vakil-yar`, `apps/bazaar`, plus
anything else found by grepping `jalaali|react-date-object|ca-persian|u-ca-persian|toJalali|jalali`
across `apps/`. No code here was changed — this is a map for whoever migrates each app, not a
migration itself; each app's files are owned by its own cards.

## shaback

| File : function | `@atlas/persian-date` replacement | Behaviour difference |
|---|---|---|
| `lib/jalali-calendar-utils.ts`: `toJalali`/`fromJalali` (internal) | `toGregorian`/`gregorianToJalali` | Uses `react-date-object/calendars/persian` directly — the **pre-ETB-M25-06 buggy calendar** (fractional-year leap approximation, wrong Nowruz 1309 and 1341→1342). Only matters for historical dates in that range; no-op for the app's real use (today's bookings). |
| `lib/jalali-calendar-utils.ts`: `getJalaliYear`/`getJalaliMonthNumber`/`getJalaliDayOfMonth` | `getJalaliYear`/`getJalaliMonth`/`getJalaliDay` | Same buggy-calendar caveat as above; `@atlas/persian-date`'s versions are Intl-backed (ICU), not react-date-object. |
| `lib/jalali-calendar-utils.ts`: `addJalaliMonths(date, amount)` | `addJalaliMonths({year,month}, offset)` + `toGregorian` | Different signature shape (Date vs. `{year,month}` pair) — the Date-based version also carries the day-of-month through react-date-object's `.add('month')`, which clamps instead of erroring on a day that doesn't exist in the target month; the package's version is pure year/month arithmetic with no day component. |
| `lib/jalali-calendar-utils.ts`: `getJalaliMonthLength` | `jalaliMonthLength(year, month)` | Same buggy-calendar caveat; otherwise equivalent (both delegate to the persian calendar's leap rule). |
| `lib/jalali-calendar-utils.ts`: `startOfJalaliMonth`/`endOfJalaliMonth`/`*Week`/`addJalaliDays`/`isSameJalali*`/`formatJalali`/`getJalaliMonthGrid`/`getJalaliWeekDays` | **no equivalent** — `@atlas/persian-date` has no calendar-grid or day-arithmetic helpers | These are UI-calendar-grid concerns (week rows, "same day" comparisons); nothing to migrate to without adding that surface to the package first. |
| `components/common/jalali-date-picker.tsx` | `JalaliDatePicker` (package export) | Package's picker is `persianJalaali`(jalaali-js)-backed since ETB-M25-06; shaback's local picker still passes `react-date-object/calendars/persian` (same old-calendar caveat as above) directly to `react-multi-date-picker`'s `<Calendar>`. |

## vakil-yar

| File : function | `@atlas/persian-date` replacement | Behaviour difference |
|---|---|---|
| `lib/ai/jalali.ts`: `jalaliToGregorian` | `toGregorian` | Hand-rolled `jdf`-style algorithm, a **third independent engine** (neither jalaali-js nor react-date-object). Not cross-checked against either; worth running through `check-exports.ts`-style validation before relying on it further. |
| `lib/ai/jalali.ts`: `parseJalaliDateTime` | no direct equivalent (combines `toGregorian` + a fixed Asia/Tehran offset + time-of-day) | Hardcodes `IRAN_OFFSET_MIN = 210` (correct only since 1401, per its own comment) — same fixed-offset convention `jalali-window.ts`'s `TEHRAN_OFFSET` uses, just not shared from there. |
| `lib/ai/jalali.ts`: `toJalaliYmd` | `toJalali`/`formatJalali`-equivalent shape | Already Intl(`en-US-u-ca-persian`)-based like the package; only cosmetic (latin digits, `/`-joined) — no real behaviour gap. |
| `lib/ai/jalali.ts`: `weekdayFa` | **no equivalent** | Simple `Intl.DateTimeFormat('fa-IR',{weekday:'long'})` wrapper; nothing calendar-specific to migrate. |
| `lib/calendar/jalali-grid.ts`: `jalaliDayOfMonth` | `getJalaliDay` | **Now redundant** — this file's own comment says `@atlas/persian-date` "has no such helper", written before ETB-M25-06 added `getJalaliDay`. Same Intl `fa-IR-u-ca-persian` pattern; safe direct swap. |
| `lib/calendar/jalali-grid.ts`: `getJalaliMonthGrid` | **no equivalent** | Computes `monthLength` + `firstWeekday` for a calendar grid; package has `jalaliMonthLength` for the first half but no weekday helper. |
| `lib/calendar/jalali-grid.ts`: `shiftJalaliMonth` | `addJalaliMonths` | **Now redundant**, same reason as `jalaliDayOfMonth` — identical zero-based-offset arithmetic, `addJalaliMonths` added in ETB-M25-06. |
| `lib/calendar/jalali-grid.ts`: `JALALI_MONTH_NAMES` | `jalaliMonthName` | **Now redundant** — identical 12-name array, now a package export. |

## bazaar

| File : function | `@atlas/persian-date` replacement | Behaviour difference |
|---|---|---|
| `lib/periods/jalali-quarter.ts` | already a correct consumer | Uses `getJalaliYear`/`getJalaliMonth`/`toGregorian` from the package directly — not hand-rolled. Its local `nextJalaliMonth` (1-month-only, unexported) duplicates a sliver of `addJalaliMonths`'s logic; low-value to change. |
| `lib/assets/run-depreciation.ts`: `JALALI_MONTH_NAMES` (declared ~line 24, used for `monthName` labels) | `jalaliMonthName` | Same 12-name array as vakil-yar's; candidate to drop once this app is migrated. |
| `lib/periods/collect-period-inputs.ts`: `JALALI_MONTH_NAMES` + `jalaliMonthLabel` | `jalaliMonthName` | File's own comment says it's a deliberate copy of `run-depreciation.ts`'s array because that one isn't exported. **Real bug found while surveying (not fixed — outside this card's paths):** `jalaliMonthLabel` builds the year with `m.jalaliYear.toLocaleString('fa-IR')`, which has `useGrouping` defaulting to `true` — `(1405).toLocaleString('fa-IR')` renders `"۱٬۴۰۵"` (thousands separator on a bare year), not `"۱۴۰۵"`. `@atlas/persian-date`'s own `jalali-window.ts` `formatMonthKey` hits this exact trap and explicitly passes `useGrouping: false` to avoid it (see that file's comment). Flagging for whoever owns `collect-period-inputs.ts`. |

## Other apps grepped, nothing hand-rolled found

`etebar` (already migrated by ETB-M25-07/08 — this is the card that did it), `ai-print-api`,
`kalapix`, and the rest of the grep hits in `apps/bazaar/**` are either consumers of
`@atlas/persian-date` (`toJalali`/`formatJalali` call sites) or unrelated matches on the substring
`date`/`jalali` in comments/variable names — no second calendar engine or hand-rolled leap/month
arithmetic found outside the files listed above.
