# A0 — Placeholder or real? (🟡 / ⬜ rows of COVERAGE.md §۱)

> کارت ۶، موج ۲. جایگزین §۲-۶ قدیم "verify all 105 routes in a browser" — این سؤال
> ("دادهٔ واقعی یا دموی باقی‌ماندهٔ Metronic؟") با خواندن فایل‌های خود صفحه در
> snapshot جواب داده می‌شود، نه کلیک در مرورگر (`RECONCILE.md` §۳). **این کارت
> مرورگر باز نکرد** — کارت ۷ مالک تأیید زنده است.
>
> snapshot: `/tmp/claude-1000/-home-saeed-projects-atlas-platform/30abedec-ff90-434c-9795-84d9a134b630/scratchpad/frontend`
> (ریشهٔ درخت — یعنی `$SNAP/app/**`, نه `$SNAP/frontend/app/**`). `BASELINE=dcbf78c`.
> شواهد: `import` واقعی به `@/lib/axios` (`api.get`/`api.post`/`api.put`) در همان مسیر
> در برابر ثابت محلی / `ComingSoonOverlay` / کامنت صریح «Mock».
>
> **نتیجه:** هر ۱۷ ردیف 🟡/⬜ از روی کد قابل تعیین بود. **صفر ردیف ⛔** — چیزی به
> کارت ۷ واگذار نشد از این دسته.

## راستی‌آزمایی شمارش

```
grep -c '🟡\|⬜' docs/shaback/COVERAGE.md   → 18 (۱۷ ردیف + خط راهنمای وضعیت بالای جدول)
```

---

## ۱. `/` و صفحات لندینگ ثابت (`/about-us` · `/post-schedule` · `/simultaneous-sending` · `/unified-comments`)

`app/(landing)/page.tsx` فقط کامپوننت‌های بخش‌های لندینگ (`hero`, `platforms`, `features`, …)
را import می‌کند، بدون `api`/`useQuery`. `app/(landing)/about-us/components/team-section.tsx`
هیچ `import`ی به `api`/`fetch` ندارد. **✔ وضعیت درست بود.**

## ۲. `/contact-us`

`app/(landing)/contact-us/components/contact-form.tsx:51` — `await api.post('/api/v1/contact', form);`
فرم واقعاً به بک‌اند وصل است. ولی هیچ `import`ی به `useRecaptchaV2`/`RecaptchaPopover` در
کل مسیر `contact-us/` نیست؛ `hooks/use-recaptcha-v2.ts` و `components/common/recaptcha-popover.tsx`
تعریف شده‌اند ولی `grep -rl RecaptchaPopover "$SNAP"` فقط خودِ فایل تعریف را برمی‌گرداند —
جایی import نمی‌شود. **✖ وضعیت اصلاح شد:** فرم واقعی، reCAPTCHA در کد وصل نیست.

## ۳. `/503`

`app/503/page.tsx` — کل صفحه یک پیام ثابت با `t('pages.error503.*')` و دکمهٔ reload/بازگشت؛
هیچ `import` به `api`/`axios`. **✔ وضعیت درست بود.**

## ۴. `/auth/account-deactivated`

`app/(protected)/auth/account-deactivated/page.tsx` و
`app/components/partials/dialogs/account-deactivated-dialog.tsx` — `grep -n "api\." ` در هر
دو فایل صفر نتیجه؛ فقط `useAuthStore` برای خواندن وضعیت محلی و `router.push`. **✔ وضعیت درست بود.**

## ۵. `/dashboard`

`app/(protected)/components/dashboard-content.tsx:54-60` سه `api.get` واقعی می‌زند
(`/workspaces/{id}/channels`, `/posts?limit=100`, `/stats/summary`) و نتیجه را به‌صورت
props پخش می‌کند:
- `channel-stats.tsx` ← `channelCounts` (از `channels` واقعی)
- `channel-views-summary.tsx` ← `stats` (از `statsSummary` واقعی)
- `highlights.tsx` ← `postStats`/`channelCounts` واقعی (`components/highlights.tsx:47`)
- `earnings-chart.tsx` ← `monthData`/`scheduledMonthData` محاسبه‌شده از `posts` واقعی
- `components/teams.tsx:67` — `api.get<TeamRow[]>('/api/v1/workspaces/${id}/teams')` واقعی؛
  فقط وقتی نتیجه خالی باشد به `SAMPLE_TEAMS` می‌افتد (`teams.tsx:80-82`)
- `components/team-meeting.tsx:16` — کل کارت در `<ComingSoonOverlay>` — این یکی واقعاً دمو است.

**✖ وضعیت اصلاح شد:** فقط `team-meeting` دمو است؛ `earnings-chart`/`teams`/`highlights` واقعی‌اند
(نه «احتمالاً دمو» همان‌طور که ردیف قدیم می‌گفت).

## ۶. شش مسیر `ConnectPlaceholderPage` (`bale`·`gap`·`igap`·`soroush`·`aparat`·`wordpress`)

هر شش `connect/page.tsx` از `app/(protected)/channels/components/connect-placeholder-page.tsx`
استفاده می‌کنند (`import { ConnectPlaceholderPage } from '../../components/connect-placeholder-page'`)؛
خودِ کامپوننت هیچ `api`/`fetch` ندارد. **✔ وضعیت درست بود.**

## ۷. هشت مسیر `/guide` (`eitaa`·`bale`·`rubika`·`gap`·`igap`·`soroush`·`aparat`·`wordpress`)

`grep -n "api\.\|fetch(\|axios\|useQuery"` روی هر ۸ فایل `guide/page.tsx` صفر نتیجه داد.
**✔ وضعیت درست بود.**

## ۸. `/features/saved-replies`

`app/(protected)/features/saved-replies/page.tsx:25` —
`const [items, setItems] = useState<SavedReply[]>([{ id: '1', title: t(...), body: t(...) }])`;
هیچ `api.`/`axios` در فایل نیست — state فقط در حافظهٔ کامپوننت، هیچ persist نمی‌شود.
**✔ وضعیت درست بود.**

## ۹. `/features/tags`

`app/(protected)/features/tags/page.tsx:19` —
`const [tags, setTags] = useState<string[]>([t('features.tags.defaultTag1'), ...])`;
افزودن/حذف تگ فقط state محلی است (`addTag`/`removeTag`، خط ۲۴-۳۲)، بدون `api`. **✔ وضعیت درست بود**
(نکتهٔ دقیق‌تر: این صفحه هم مثل saved-replies تعاملی-محلی است، نه صرفاً یک متن ثابت — ولی چون
persist نمی‌شود همان سطل ⬜ درست است).

## ۱۰. `/workspace/billing/enterprise`

`shared/use-billing-data.ts:79-87` — پنج `api.get` واقعی (`subscriptions/plans`,
`workspaces/{id}`, تراکنش‌ها، روش‌های پرداخت، `billing/summary`) از طریق
`BillingDataProvider` → `useBillingContext`. `enterprise/components/company-profile.tsx:66-70`
هم مستقیماً `api.get('/api/v1/workspaces/{id}/members/')` می‌زند. هیچ آرایهٔ محلی هاردکد
به‌جز متن‌های UI پیدا نشد. **✖ وضعیت اصلاح شد:** ✅ کاملاً واقعی، نه 🟡.

## ۱۱. `/workspace/billing/basic` و `/workspace/billing/history`

هر دو از همان `useBillingContext` تغذیه می‌شوند:
- `basic/components/details.tsx:23` — `useBillingContext()`
- `basic/components/plan.tsx:9` (import) + استفاده در بدنه
- `basic/components/payment-methods.tsx:26` — `paymentMethods.map(...)` از context؛ فقط وقتی
  آرایه خالی باشد یک fallback محلی (Zibal/کارت‌به‌کارت/کیف‌پول ایتا) نشان می‌دهد (خط ۴۰-۶۵)
- `history/components/invoicing.tsx:47` — `const { invoiceRows } = useBillingContext();`

هیچ‌کدام «دموی Metronic» ثابت نیستند. **✖ وضعیت اصلاح شد:** ✅ واقعی (با fallback محلی فقط
برای حالت خالی، مثل teams.tsx در دشبورد)، نه ⬜ static.

## ۱۲. `/other/apps-extras` · `/other/beta-features` · `/other/refer`

`grep -n "api\.\|useQuery\|fetch("` روی هر سه `page.tsx` صفر نتیجه. **✔ وضعیت درست بود.**

## ۱۳. `/account/home/profile` + `/account/home/edit-profile`

- `edit-profile/components/personal-info.tsx:130` — `api.post('/api/v1/account/avatar', ...)`
  و خط ۲۹۹ — `api.put('/api/v1/account/profile', {...})` → واقعی.
- `edit-profile/components/work.tsx:41` — `api.put('/api/v1/workspaces/${id}', {...})` → **واقعی**،
  برخلاف ردیف قدیمی که آن را جزو دمو شمرده بود.
- `edit-profile/components/community-badges.tsx:5` و `connections.tsx:6` —
  `import { ComingSoonOverlay }` و کل بدنه داخل آن — دمو.
- `profile/components/contributors.tsx:8`، `profile/components/recent-uploads.tsx:8` —
  همان الگو، `ComingSoonOverlay` — دمو.

**✖ وضعیت اصلاح شد:** اطلاعات شخصی و `work` هر دو واقعی؛ فقط
`community-badges`/`connections`/`recent-uploads`/`contributors` دمو — `work` باید از فهرست دمو حذف شود.

## ۱۴. `/account/appearance`

`settings-sidebar/components/advanced-settings-appearance.tsx:27` — `useTheme()` از
`next-themes`، تغییر حالت روشن/تاریک واقعاً کار می‌کند؛ همان فایل خط ۱۰۲ بخش «نوار کناری
شفاف» را در `<ComingSoonOverlay>` می‌گذارد. `components/accessibility.tsx:91` و
`components/disable-default-drand.tsx:29` هم کامل در `ComingSoonOverlay`. **✔ وضعیت درست بود**
(ترکیب واقعی/دمو دقیقاً همان‌طور که 🟡 نشان می‌داد).

## ۱۵. `/account/security/overview`

- `authentification.tsx:69,113,146,151` — چهار `api.` واقعی (identities، unlink، تغییر/تنظیم رمز)
- `trusted-devices.tsx:134,172` — `api.get('/api/v1/auth/sessions')` + `api.post(.../revoke)`
- `login-sessions.tsx:130` — `api.get('/api/v1/auth/audit/logins?limit=5')`
- `quick-settings.tsx:40` — `api.post('/api/v1/auth/sessions/revoke-all')` واقعی؛ ولی همان فایل
  خط ۷۰ — `const isComingSoon = index === 0; // the enforce-2FA row is not wired up yet`
- `general-settings.tsx:119` — `const isComingSoon = true;` (کل کارت به‌صورت ثابت دمو)

**✔ وضعیت درست بود** — ترکیب دقیقی از واقعی و دمو («بخشی» در متن قدیم درست است).

## ۱۶. `/account/security/backup-and-recovery`

`backup-and-recovery/components/backup-data.ts` خط ۱-۳ صراحتاً کامنت دارد:
`// Mock backup history. Placeholder rows only — the card sits behind a coming-soon overlay
until real backup/restore ships.` — `use-backup.ts:31` مستقیماً `getBackupData(t)` را
می‌خواند، هیچ `api.` در کل مسیر نیست (`grep -rn "api\." backup-and-recovery/` صفر نتیجه).
`backup-settings.tsx:80` هم کل تنظیمات را در `<ComingSoonOverlay>` می‌گذارد.

**✖ وضعیت اصلاح شد:** نه «عمدتاً دمو» — **کاملاً** دمو، صفر تماس API. همچنین عدد خط فایل:
`wc -l backup-data.ts` → **۵۸۷** خط، نه ۵۸۴ (کارت عدد ۵۸۴ را انتظار داشت؛ عدد واقعی ۵۸۷ است).

---

## جمع‌بندی

| ردیف | وضعیت قبلی | A0 | نتیجه |
|---|---|---|---|
| `/`, `/about-us`, ... | ⬜ static | ✔ | تأیید |
| `/contact-us` | 🟡 فرم+reCAPTCHA | ✖ | فرم واقعی، reCAPTCHA وصل نیست |
| `/503` | ⬜ static | ✔ | تأیید |
| `/auth/account-deactivated` | ⬜ static | ✔ | تأیید |
| `/dashboard` | 🟡 (۴ مورد دمو فرض‌شده) | ✖ | فقط team-meeting دمو |
| ۶× `ConnectPlaceholderPage` | ⬜ | ✔ | تأیید |
| ۸× `/guide` | ⬜ static | ✔ | تأیید |
| `/features/saved-replies` | ⬜ state محلی | ✔ | تأیید |
| `/features/tags` | ⬜ static | ✔ | تأیید |
| `/workspace/billing/enterprise` | 🟡 | ✖ | کاملاً واقعی (✅) |
| `/workspace/billing/basic`+`/history` | ⬜ static دمو | ✖ | کاملاً واقعی (✅) |
| `/other/*` (۳ مسیر) | ⬜ static | ✔ | تأیید |
| `/account/home/profile`+`edit-profile` | 🟡 | ✖ | work واقعی است، نه دمو |
| `/account/appearance` | 🟡 | ✔ | تأیید |
| `/account/security/overview` | 🟡 بخشی | ✔ | تأیید |
| `/account/security/backup-and-recovery` | 🟡 عمدتاً دمو | ✖ | کاملاً دمو (نه عمدتاً) |

**۱۷ ردیف بررسی شد، ۱۱ ردیف تأیید (✔)، ۶ ردیف اصلاح شد (✖)، صفر ردیف ⛔.**
