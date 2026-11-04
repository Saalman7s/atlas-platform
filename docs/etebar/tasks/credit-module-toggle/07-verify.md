## کارت ۰۷ — بازبینی یکجای کل بسته (تنها کارت مرورگری)

`agent:` impl-verify · `commit:` `docs(etebar):` برای گزارش · `test(etebar):` برای درایور
`paths:`
- `docs/etebar/tasks/credit-module-toggle/07-VERIFY-RESULT.md` (تازه)
- `apps/etebar/scripts/credit-module/**` (تازه — درایور)

> 🔴 **قاعدهٔ مرورگر (سعید، ۱۴۰۵/۰۸/۰۹):** کارت‌های ۰۰ تا ۰۶ مرورگر نزدند. همهٔ سنجش زنده
> این‌جاست — سایدبار و هیرو فقط در مرورگر دیده می‌شوند (کلاینتی‌اند و `curl` نشانشان نمی‌دهد).

`copy:`
- کلاس `Client` (ورود برنامه‌ای) و `check(id,label,ok,detail)`:
  `apps/etebar/scripts/e2e-phase-a/lib.mjs` خطوط ۲۴-۶۹ (`signIn` در ۵۵) و ۷۱-۷۵ — بازنویسی نشود.
- شکل گزارش: `apps/etebar/scripts/e2e-phase-a/README.md` (جدول ردیف/وضعیت/شاهد).
- **راه‌اندازی مرورگر** — عیناً همین، آزموده‌شده (`landing-session/PACK.md` §۶):
  ```js
  import { createRequire } from 'node:module'
  const require = createRequire('/home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7/')
  const { chromium } = require('/home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7/node_modules/.pnpm/playwright-core@1.49.0/node_modules/playwright-core')
  const b = await chromium.launch({ channel: 'chrome', headless: true })
  ```
  `playwright-core` از ریشه resolve **نمی‌شود** و `await import` ی آن `undefined` می‌دهد ⇒ همین
  مسیر مطلق و همین `require` ی CJS. **MCP مرورگر ممنوع** — مشترک است.

`spec:` `PACK.md` §۹ (شرط‌های پذیرش) · §۳ (دامنه) · §۴ (ماشین حالت) · §۷ (کد خطا و رشته‌ها)

`must:`
- **هیچ فایل سورسی ادیت نشود** (فقط دو مسیر مالکیتی بالا). چیزی شکست ⇒ در گزارش بنویس؛ جدول
  `PACK.md` را `❌` نکن — کار مدیر است.
- اجرا روی build ی production:
  ```bash
  cd /home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7
  pnpm --filter @atlas/etebar build 2>&1 | tee /tmp/etb-credit-build.log
  cd apps/etebar && PORT=4110 ETEBAR_KYC_PROVIDER=mock ./node_modules/.bin/next start &
  ```
  پورت **۴۱۱۰**. ⚠️ **۴۱۰۱ را لمس نکن** (dev ی bazaar). ۴۱۰۰ ممکن است dev ی agent دیگری باشد.
- دو نقش با SQL پیدا شوند (با توصیف نام نبر): یک `SUPER_ADMIN` و یک `ADMIN`/`OPERATOR`، و یک
  عضو (`PERSONNEL` با `Personnel`):
  ```sql
  select email, phone, role from "User" where password is not null order by role limit 20;
  ```
- **مقدار کلید را اول بخوان، در پایان برگردان** (و در گزارش نقل کن):
  ```bash
  docker exec atlas-postgres-dev psql -U atlas -d etebar_db -Atc \
    "select value from \"SystemSetting\" where key='creditModule.enabled'"
  ```
  ⚠️ این کلید روی dev مشترک است؛ بازهٔ زمانی تغییرش را در گزارش بنویس.
- `scripts/credit-module/check.mjs` این **ده** ردیف را با `check(...)` چاپ کند و با کد خروج
  غیرصفر در صورت شکست خارج شود (`BASE` از env، پیش‌فرض `http://localhost:4110`):

  | # | ردیف | شاهد |
  |---|---|---|
  | ۱ | کلید خاموش · `ADMIN` · شش مسیر اعتبار | هر شش `200` و متن **«به‌زودی»** فارسی در DOM؛ رشتهٔ `Coming soon` ی انگلیسی **نیست** |
  | ۲ | کلید خاموش · `SUPER_ADMIN` · شش مسیر | هر شش `200` و محتوای واقعی؛ متن «به‌زودی» **نیست** |
  | ۳ | کلید خاموش · `ADMIN` · سایدبار `/dashboard/overview` | آیتم‌های «اعتبارات»، «خریدهای اعتباری»، «معرفی‌نامه‌ها»، «اقساط»، «تسویه حساب» نشان «به زودی» دارند و `href` ندارند |
  | ۴ | کلید خاموش · `SUPER_ADMIN` · سایدبار | همان پنج آیتم نشان **ندارند** و `href` دارند |
  | ۵ | کلید خاموش · `ADMIN` · پنج API ی §۳ | `403` و بدنه با `CREDIT_MODULE_DISABLED` |
  | ۶ | کلید خاموش · `SUPER_ADMIN` · همان پنج API | هیچ `CREDIT_MODULE_DISABLED` ی نمی‌گیرد |
  | ۷ | کلید **روشن** · `ADMIN` · شش مسیر + پنج API | محتوای واقعی و بی `403` (صفر رگرسیون) |
  | ۸ | کلید خاموش · عضو واردشده · لندینگ `/` | دکمهٔ سوم با متن «سامانه اعتبار — به‌زودی» و `aria-disabled` دیده می‌شود و **کلیک ناوبری نمی‌کند** |
  | ۹ | کلید روشن · عضو واردشده · لندینگ | دکمهٔ سوم یکی از چهار متن §۴ است و `href` دارد (کدام `action` را نقل کن) |
  | ۱۰ | هیچ عدد اعتباری در پاسخ `/api/session/landing` | `grep -cE 'availableCredit\|monthlyLimit\|currentDebt'` ⇒ **۰** |

- **ردیف‌های ۳ و ۴ و ۸ و ۹ فقط با مرورگر** به‌دست می‌آیند (سایدبار و جزیره‌ی هیرو کلاینتی‌اند).
  بقیه را با `curl`/`Client` بزن — مرورگر را بی‌جا باز نکن.
- حالت‌های `action` ی ردیف ۹ را با SQL روی یک پرسنل آزمایشی بساز و **برگردان** (الگو:
  `04-api-close.md` و `05-landing-credit-cta.md`). اگر فقط یک حالت را توانستی بسازی، همان را
  نقل کن و بقیه را «پیش‌شرط موجود نیست» بنویس — **`❌` نیست** (`IMPLEMENTATION_MANAGEMENT.md` §۴-۶ب).
- خاموش‌کردن `next start` در پایان (`kill %1`) و نوشتنش در گزارش.
- شاهد اضافهٔ بی‌مرورگر: `pnpm --filter @atlas/etebar typecheck` و
  `pnpm --filter @atlas/etebar test` (هر دو باید سبز باشند؛ خروجی خطی‌شان نقل شود).

`test:` host — همان دستورهای بالا، به‌علاوه:
```bash
BASE=http://localhost:4110 node apps/etebar/scripts/credit-module/check.mjs
```

`pass:` فایل `07-VERIFY-RESULT.md` وجود دارد و برای **هر ده** ردیف یک وضعیت و یک شاهدِ
نقل‌شده (عدد، رشته یا کد خروج) دارد؛ ردیف‌های ۱، ۲، ۵، ۶ و ۷ سبزند؛ `typecheck` و `test` سبزند؛
و کلید `creditModule.enabled` به مقدار اولیه برگشته (با یک `select` ی پایانی در گزارش).
