# A2 — `components/ui` و تکراری‌های هم‌خانواده → `@atlas/ui`

| | |
|---|---|
| **مدل** | Sonnet 5 · high — ⚠️ اگر روی کارت ۳ از ~۲۰۰ پیام گذشت، متوقف شو و گزارش بده (درس فاز ۱۶ بازار: قضاوت‌های ریز Metronic به Opus می‌کشد) |
| **پیش‌نیاز** | A1 ✅ |
| **خروجی** | `apps/shaback/components/ui/` فقط `calendar/` دارد؛ همه‌چیز دیگر از `@atlas/ui` |
| **مالکیت** | `apps/shaback/components/ui/**` · `apps/shaback/{hooks,lib,providers,components/common}/<فقط فایل‌های جدول کارت ۴>` · **خطوط import** در `apps/shaback/**` · `packages/core/ui/components/ui/<فایل‌های جدید>` · `packages/core/ui/index.ts` (فقط افزودن) · `packages/core/ui/package.json` (فقط افزودن dependency) · `docs/shaback/audit/A2-*.md` · ردیف A2 |

---

## ۰ — اول از کاربر بپرس (AskUserQuestion)

1. **تغییر فایل‌های موجود `packages/core/ui`:** برای ردیف‌های `drift` که تغییر شبک یک اصلاح عمومی است، اجازهٔ اعمال در core (فقط سازگار با گذشته، روی همهٔ اپ‌ها اثر دارد) — یا همه در شبک به‌صورت wrapper محلی بمانند تا B1؟ پیشنهاد: اعمال در core + فهرست در گزارش.
2. **toast (T8):** تنها فایل `react-hot-toast` به `sonner` منتقل شود؟ پیشنهاد: بله.
3. هر ردیف `neither` در `A0-ui-classes.md` که diff آن بیش از ~۴۰ خط است را با خلاصهٔ یک‌خطی نشان بده و بپرس: «core بماند» · «شبک به core» · «wrapper محلی».

---

## ۱ — بخوان

`docs/shaback/audit/A0-ui-classes.md` (کامل، با diffها) · `docs/core/architecture/METRONIC_SYNC.md` §۵ (قاعدهٔ import `ui-component`) · `docs/core/AGENT_TEMPLATE.md`

---

## ۲ — کارت

**۱. بازتولید طبقه‌بندی روی درخت فعلی** (A1 ممکن است فرمت را عوض کرده باشد):
```bash
scripts/migration/shaback/ui-classify.sh apps/shaback/components/ui \
  packages/core/ui/components/ui vendor/metronic/metronic-tailwind-react-demos/components/ui \
  > docs/shaback/audit/A2-ui-classes.md
```

**۲. اعمال قاعده به‌ازای هر ردیف:**

| class | vendor-match | اقدام |
|---|---|---|
| `identical-modulo-imports` | هر | حذف فایل از شبک |
| `drift` | `shaback=vendor` | core اصلاح عمدی دارد → حذف فایل از شبک (تفاوت دیداری احتمالی را در گزارش بنویس، مثل اسکرول dialog) |
| `drift` | `core=vendor` | شبک عمداً تغییر داده → diff را بخوان: اصلاح عمومی → طبق سؤال ۱؛ مختص شبک → `apps/shaback/components/ui-local/<name>.tsx` که **روی** کامپوننت `@atlas/ui` ساخته شود (نه کپی کامل) |
| `drift` | `neither` | طبق جواب سؤال ۳؛ پیش‌فرض همان ردیف بالا |
| `shaback-only-in-vendor` | — | فایل را **از vendor** (نه از شبک) به `packages/core/ui/components/ui/` کپی کن، importها طبق `ui-component`، export در `index.ts`، dependencyها در `package.json` پکیج. اگر نسخهٔ شبک ≠ vendor بود، تفاوت شبک را روی آن اعمال کن |
| `empty` | — | حذف؛ `grep -rn "components/ui/file-upload'" apps/shaback` → importها به `@atlas/ui` |
| `calendar/` | — | دست نزن — B11 |

هر تفاوتی که روی نسخهٔ vendor اعمال کردی (دو ردیف آخر جدول و سؤال ۱) را در
`docs/shaback/audit/A2-ui-deltas.md` ثبت کن: فایل · خلاصه · **دلیل** · diff. این فهرست ورودی patchهای B1 است.

**۳. بازنویسی import:**
```bash
cd apps/shaback
grep -rlE "from '@/components/ui/" --include=*.ts* . | grep -v "components/ui/calendar"
```
هر import از فایل حذف‌شده → `import { … } from '@atlas/ui'`. importهای پیش‌فرض/نام‌متفاوت را با export واقعی `packages/core/ui/index.ts` تطبیق بده؛ export گمشده = افزودن به `index.ts`، نه کپی محلی.

**۴. تکراری‌های غیر `ui`** — همان روش، مقایسه با `packages/core/ui/<مسیر>`:

| شبک | core |
|---|---|
| `hooks/use-copy-to-clipboard.ts` · `use-file-upload.ts` · `use-mobile.tsx` · `use-mounted.ts` | `packages/core/ui/hooks/*` |
| `lib/utils.ts` (`cn`) · `lib/helpers.ts` | `packages/core/ui/lib/*` — ⚠️ امروز از `index.ts` export **نمی‌شوند**؛ export را اضافه کن |
| `components/common/{container,content-loader,screen-loader,toolbar}.tsx` | `packages/core/ui/components/common/*` |
| `providers/settings-provider.tsx` · `theme-provider.tsx` | `packages/core/ui/providers/*` — الگوی استفاده: `apps/etebar/app/providers.tsx` (`SettingsProvider initialSettings={APP_SETTINGS}`) |

اگر امضای نسخهٔ core متفاوت است (مثلاً `useSettings` شبک مقدار پیش‌فرض بیرون از Provider برمی‌گرداند)، رفتار شبک را حفظ کن: اول بررسی کن core همان را دارد؛ اگر نه، طبق سؤال ۱.

**۵. toast:** طبق سؤال ۲.

---

## ۳ — شرط قبولی (قابل مشاهده)

```bash
ls apps/shaback/components/ui                                            # فقط calendar
grep -rnE "from '@/components/ui/" apps/shaback --include=*.ts* | grep -v calendar | wc -l   # 0
pnpm typecheck                                                            # کل مخزن — تغییر core روی بقیه اثر دارد
pnpm --filter @atlas/shaback build
```
مقایسهٔ کنار‌به‌کنار در مرورگر — فرانت قدیم `:3000` و `apps/shaback` `:3015`، هر دو روی یک backend، در دو عرض ۱۲۸۰ و ۳۷۵:
- [ ] `/posts/create` (dialog دسته‌بندی، select کانال، date/time picker)
- [ ] `/admin/users` (DataGrid: مرتب‌سازی، صفحه‌بندی، ستون‌ها)
- [ ] `/workspace/create` · `/channels/eitaa/connect` (stepper)
- [ ] sheet اعلان و چت در ۳۷۵ (کشیدن دسته)
- [ ] `/calendar` (drag یک پست)
- [ ] کنسول هر دو: خطای جدید در `:3015` که در `:3000` نیست = صفر

هر تفاوت دیداری در `docs/shaback/audit/A2-visual.md`: صفحه · قبل/بعد · عمدی (از core) یا باگ.

## ۴ — کامیت

```
refactor(shaback): A2 — dedupe UI onto @atlas/ui
```
اگر `packages/core/ui` تغییر کرد، در بدنهٔ کامیت فهرست فایل‌های core و اپ‌های اثرپذیر.
