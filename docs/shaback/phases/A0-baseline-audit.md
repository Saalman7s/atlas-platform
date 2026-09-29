# A0 — baseline، ممیزی، تأیید زندهٔ پوشش

| | |
|---|---|
| **مدل** | Sonnet 5 · high |
| **پیش‌نیاز** | P0 در `ROADMAP.md` ✅ (master شبک دیپلوی شده) |
| **خروجی** | `docs/shaback/audit/*.md` · ستون «A0» کامل در `COVERAGE.md` · هش baseline در `ROADMAP.md` |
| **مالکیت** | `docs/shaback/audit/**` · `docs/shaback/COVERAGE.md` · ردیف‌های P0/A0 در `docs/shaback/ROADMAP.md` |
| **ممنوع** | هر تغییر کد در اطلس یا در مخزن شبک |

---

## ۰ — اول از کاربر بپرس (AskUserQuestion)

1. **هش baseline** چیست؟ (کامیتی از مخزن شبک که P0 به پروداکشن برد). اگر P0 انجام نشده → کار را متوقف و گزارش کن.
2. **ورود در dev:** با کدام شماره/رمز وارد شوم و کد OTP را از کجا ببینم (لاگ backend؟)؟ یک کاربر **مدیر** و یک کاربر **عادی** لازم است.
3. **کانال تست:** کانال ایتا/روبیکای تستی به backend dev وصل است؟ (برای تأیید زندهٔ انتشار؛ اگر نه، ردیف‌های انتشار «⛔ بدون کانال تست» می‌خورند)

---

## ۱ — بخوان

`docs/shaback/PLAN.md` (کامل) · `docs/shaback/COVERAGE.md` · `docs/core/playbook/PITFALLS.md` ت۱، ت۴، ت۶

---

## ۲ — کارت

**۱. snapshot مبدأ از baseline (نه از working tree کاربر):**
```bash
SP=<scratchpad نشست>
git -C /home/saeed/projects/shaback cat-file -t <BASELINE>          # باید commit
git -C /home/saeed/projects/shaback archive <BASELINE> frontend | tar -x -C "$SP"
ls "$SP/frontend/package.json"
```
در `docs/shaback/audit/A0-baseline.md` بنویس: هش، تاریخ کامیت، خروجی `git -C … log -1 --format='%H %ci %s' <BASELINE>`، و فرمان بالا (A1 همین را اجرا می‌کند).

**۲. شمارش مسیر و بازتولید شواهد:**
```bash
find "$SP/frontend/app" -name page.tsx | wc -l
```
اگر ≠ ۱۰۵: مسیرهای اضافه/کم را پیدا کن و جدول `COVERAGE.md` را اصلاح کن (ردیف جدید با وضعیت از کد).

**۳. طبقه‌بندی UI برای A2:**
```bash
scripts/migration/shaback/ui-classify.sh "$SP/frontend/components/ui" \
  packages/core/ui/components/ui vendor/metronic/metronic-tailwind-react-demos/components/ui \
  > docs/shaback/audit/A0-ui-classes.md
```
انتظار (روی `9b729c0`): ۳۹ `identical-modulo-imports` · ۱۷ `drift` · ۲۱ `shaback-only-in-vendor` · ۱ `empty`. اگر عدد دیگری شد، همان را گزارش کن. زیر جدول، برای هر ردیف `drift` با `core=vendor` یا `neither` خروجی `diff -w` دو فایل را در یک بلوک `<details>` بگذار — A2 روی همین تصمیم می‌گیرد.

**۴. کد و dependency مرده (knip):**
```bash
cd "$SP/frontend" && pnpm install --frozen-lockfile && pnpm dlx knip --reporter markdown > "$SP/knip.md"
```
خروجی را در `docs/shaback/audit/A0-dead-code.md` به سه فهرست تبدیل کن: **فایل‌های بی‌مصرف** · **dependencyهای بی‌مصرف** · **مشکوک** (فایلی که knip بی‌مصرف می‌داند ولی با رشتهٔ مسیر، `dynamic()`، یا از `proxy.ts`/`DISABLED_PREFIXES` مرجع دارد). برای هر فایل فهرست اول با `grep -rn "<basename>" "$SP/frontend" --include=*.ts*` تأیید کن. **exportهای بی‌مصرف را نادیده بگیر.**
نسخهٔ knip را ثبت کن.

**۵. env:**
```bash
grep -rhoE 'process\.env\.[A-Z_]+' "$SP/frontend" --include=*.ts --include=*.tsx --include=*.mjs | sort -u
```
در `docs/shaback/audit/A0-env.md` جدول: متغیر · کجا خوانده می‌شود · مقدار dev در `/home/saeed/projects/shaback/.env.example` یا compose · مقدار prod (فقط نام، نه مقدار محرمانه) · لازم در `apps/shaback`؟

**۶. تأیید زندهٔ COVERAGE — مهم‌ترین کارت:**
backend و frontend قدیم را بالا بیاور (`PLAN.md` §۷)، با ابزار مرورگر (`mcp__Claude_Browser__*`) روی `http://localhost:3000`:
- هر ردیف `COVERAGE.md` §۱ را باز کن؛ برای ✅ یک عمل واقعی (بارگذاری داده، یک فیلتر، یک ذخیره که قابل برگشت است) انجام بده.
- ستون «A0» را پر کن: `✔` (همان وضعیت) · `✖ <وضعیت واقعی>` (و ستون وضعیت را اصلاح کن) · `⛔ <دلیل>`.
- هر خطای کنسول یا پاسخ 4xx/5xx را در `docs/shaback/audit/A0-live.md` با مسیر ثبت کن — این‌ها **باگ مبدأ** هستند و در A نباید «درست» شوند؛ فقط ثبت.
- ردیف‌های §۲ (غیرمسیری): حداقل یک مشاهدهٔ رفتاری (مثلاً 402 → toast تمدید؛ منوی پایین در عرض ۳۷۵).

---

## ۳ — شرط قبولی (قابل مشاهده)

- [ ] `grep -cE '\| +\| +\|$' docs/shaback/COVERAGE.md` → `0` (هیچ ردیفی که هم A0 و هم A✔ خالی باشد)
- [ ] پنج فایل `docs/shaback/audit/A0-{baseline,ui-classes,dead-code,env,live}.md` وجود دارند
- [ ] ردیف P0 در `ROADMAP.md` هش baseline را دارد
- [ ] گزارش نهایی: تعداد ✔/✖/⛔، سه مورد مهم از `A0-live.md`، و هر اختلاف عددی با این سند

## ۴ — کامیت

```
docs(shaback): A0 — baseline audit and live coverage verification
```
فقط `docs/shaback/audit/**`، `docs/shaback/COVERAGE.md`، `docs/shaback/ROADMAP.md`. `git status` قبل از کامیت.
