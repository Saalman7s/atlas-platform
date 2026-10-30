## کارت ۰۴ — دو جایگاه پویا: هدر و هیرو

`agent:` impl-build · `commit:` `feat(etebar):`
`paths:`
- `apps/etebar/app/(landing)/components/session/` (کل پوشه، تازه)
- `apps/etebar/app/(landing)/components/header.tsx`
- `apps/etebar/app/(landing)/components/hero.tsx`
- `apps/etebar/app/(landing)/layout.tsx` (فقط افزودن `<SessionIndicatorScript/>`)
- `apps/etebar/config/landing.ts` (فقط افزودن بلوک `session` + تایپش)

> ⚠️ **دو تغییر در ۱۴۰۵/۰۸/۰۹:** (الف) محتوای حالت واردشده بر اساس پاسخ سعید («بی فاز منفی»)
> بازنویسی شد؛ (ب) `apps/etebar/scripts/landing-session/**` و **کل تست مرورگری** از این کارت
> به کارت ۰۷ منتقل شد. این کارت مرورگر **نمی‌زند** و اسکریپت تست **نمی‌نویسد**.

`copy:`
- ظاهر دکمه‌ها: `components/primitives.tsx` — `CTA_STYLES`/`CTA_SIZES` (خط ۸۰-۹۱). دکمهٔ «ورود به
  پیشخوان» = `variant="primary"`، دکمهٔ هدر = `size="sm"`، دکمهٔ هیرو = `size="lg"`.
  `CtaButton` خودش از کلاینت **ایمپورت نشود** (فایلش `@/config/landing` را می‌آورد) — کلاس‌ها را
  در یک `button.tsx` کوچک داخل `session/` تکرار کن، با کامنت «مبدأ: primitives.tsx:80-91».
- الگوی «محتوای سرور به‌عنوان prop داخل جزیرهٔ کلاینت»: `components/header.tsx:46-49` ↔
  `components/mobile-menu.tsx:4,53`.

`spec:` `PACK.md` §۷ (نام‌ها و رشته‌ها) · §۱۰ (تصمیم‌های پس از پاسخ سعید) · §۴ (تله‌ها) · §۲ بندهای ۱-۴

`must:`
- `session/slots.module.css` — نمایش اسلات‌ها **فقط** از این‌جا:
  `.guestRow{display:flex}` · `.sessionRow{display:none}` · `.sessionCol{display:none}` و سه قاعدهٔ
  `:global([data-atlas-session='in'])` که اولی را `none` و دو تای بعدی را `flex`/`block` کند.
  ⚠️ **هیچ utility ی display ی Tailwind روی خود اسلات‌ها نیاید** (`flex`/`hidden`/`block`) —
  هم‌تخصیص‌اند و ترتیب تعیین‌کننده می‌شود. `gap`/`items-*`/`flex-wrap` آزاد است.
- `session/header-session.tsx` و `session/hero-session.tsx`، هر دو `'use client'`:
  `<SessionArea<LandingShareState> endpoint="/api/session/landing" …>` از `@atlas/auth/session/client`.
  رشته‌ها **به‌صورت prop از سرور** می‌آیند (`header.tsx`/`hero.tsx` آن‌ها را از
  `getLandingContent().session` می‌دهند)؛ `@/config/landing` در این دو فایل ایمپورت **نشود**.
  render-prop از Server Component قابل انتقال نیست ⇒ همین دو wrapper دلیل وجودشان است.

### محتوای حالت واردشده — جدول کامل، سه حالت و نه بیشتر

| `member` | `purchaseOpen` | `shareQuantity` | هیرو | هدر |
|---|---|---|---|---|
| `true` | `true` | `> 0` | `greeting` + خط `balance` + **«خرید سهام»** + «ورود به پیشخوان» | `greeting` + «خرید سهام» + «ورود به پیشخوان» |
| `true` | `true` | `0` | `greeting` + **`zeroSharesInvite`** (به‌جای خط `balance`) + «خرید سهام» + «ورود به پیشخوان» | همان ردیف بالا (هدر هیچ خط متنی ندارد) |
| `true` | `false` | هر چه | `greeting` + خط `balance` **فقط اگر `> 0`** + «ورود به پیشخوان» + **«گزارش تعاونی»** | `greeting` + «ورود به پیشخوان» |
| `false` | — | `null` | `greeting` + «ورود به پیشخوان» | `greeting` + «ورود به پیشخوان» |

- 🚫 **هیچ متن منفی، در هیچ حالتی.** نه «پروفایل کامل نیست»، نه «سقف پر»، نه «خرید باز نیست»،
  نه پیام مهلت، نه «در انتظار تأیید»، نه رشتهٔ `۰ سهم`. payload ی کارت ۰۱ هم اصلاً چنین فیلدی
  ندارد ⇒ اگر خودت متنی اضافه کنی، از هوا ساخته‌ای. **اضافه نکن.**
- 🚫 هیچ `if` ی روی چیزی جز همین سه فیلد (`member` · `purchaseOpen` · `shareQuantity`) ننویس.
- «گزارش تعاونی» **فقط در هیرو** (هدر جا ندارد) و فقط در ردیف سوم جدول.
- `zeroSharesInvite` از `config/landing.ts` خوانده می‌شود. ⛔ **جمله را در کامپوننت هاردکد نکن و
  جمله‌ی خودت را جای آن نگذار** — مقدار فعلی **تأییدنشده** است و مدیر پیش از کامیت از سعید
  می‌پرسد (`PACK.md` §۱۱ سؤال ۲).
- ارقام فارسی با `toLocaleString('fa-IR')` **در خود جزیره**؛ `faDigits` ی `primitives.tsx:8`
  ایمپورت نشود (فایلش config را می‌آورد).
- RTL: `ps-`/`pe-`/`ms-`/`me-`، نه `pl-`/`mr-`.
- اسکلت: همان کلاس‌های ارتفاع/padding دکمه‌های واقعی + عرض صریح (`h-9 w-24`/`w-28`) +
  `animate-pulse` + `aria-hidden`. اسلات هیرو یک `min-h-[Npx]` صریح بگیرد که با **بلندترین**
  حالت جدول بالا (نام + یک خط + دو دکمه) جور باشد. چون این کارت مرورگر نمی‌زند، عدد را از
  مجموع کلاس‌های ارتفاع/`leading`/`gap` ی خودِ markup **حساب کن و در کامنت بنویس که از کجا آمد**؛
  سنجش واقعی ≤۲px اختلاف، کار کارت ۰۷ است.
- `header.tsx`: wrapper های موجود **سر جایشان بمانند** — گروه دسکتاپ (`hidden … md:flex`، خط ۴۱)
  و `children` ی `MobileMenu` (خط ۴۶-۴۹) هر دو **درون** خودشان یک `<HeaderSession>` می‌گیرند.
  محتوای مهمان = همان `loginLink(...)` و `CtaButton` ی فعلی، عیناً، به‌عنوان prop ی `guest`.
- `hero.tsx`: فقط محتوای `div` ی خط ۴۵-۴۹ به `<HeroSession>` سپرده شود؛ کلاس‌های `ENTER` و
  انیمیشن‌های موجود دست نخورند. دکمهٔ دوم مهمان (`CREDIT_MEMBERSHIP_CTA`، «عضویت در سامانه
  اعتبار» با `soon`) **دست نخورد** — دکمهٔ سوم حالت واردشده کار بستهٔ `credit-module-toggle` است،
  نه این کارت.
- `config/landing.ts`: بلوک تازهٔ `session` در تایپ `LandingContent` + مقدارش در `getLandingContent()`،
  با **شش** کلید جدول `PACK.md` §۷ (`greeting`, `panelCta`, `purchaseCta`, `reportCta`, `balance`,
  `zeroSharesInvite`). بالای `zeroSharesInvite` عیناً این کامنت:
  `// TODO(saeed): جمله‌ی جانشین — تأییدنشده. سه گزینه در docs/etebar/tasks/landing-session/PACK.md §۱۱`
  و بالای `reportCta`: `// مقصد موقت: صفحه‌ی «گزارش تعاونی» برای عضو وجود ندارد — PACK.md §۱۱ سؤال ۱`
  متن‌های تازه از اول **«پیشخوان»** بنویسند، نه «پنل». بقیهٔ فایل دست نخورد — ۱۰ رشتهٔ قدیمیِ
  «پنل» مال کارت ۰۵ است.
- ⛔ **مرورگر نه، و هیچ فایلی زیر `apps/etebar/scripts/` نساز** (`PACK.md` §۸) — کارت ۰۷ مالکش است.

`test:` host (`PORT=4100 ETEBAR_KYC_PROVIDER=mock pnpm dev:etebar`)
```bash
cd /home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7
pnpm --filter @atlas/etebar typecheck
curl -s http://localhost:4100/ > /tmp/etb-landing-04.html
grep -c 'data-atlas-session-slot' /tmp/etb-landing-04.html        # انتظار: ۶
grep -c 'atlas_signed_in'         /tmp/etb-landing-04.html        # انتظار: ≥ ۱
grep -o 'ورود به پیشخوان\|خرید سهام\|گزارش تعاونی' /tmp/etb-landing-04.html | sort | uniq -c
grep -cE 'کامل نیست|سقف|باز نیست|در انتظار تأیید|۰ سهم|مهلت' /tmp/etb-landing-04.html   # انتظار: ۰
grep -rn "display:\|hidden\|\bflex\b" apps/etebar/app/\(landing\)/components/session/slots.module.css
grep -rnE 'className="[^"]*\b(flex|hidden|block)\b' apps/etebar/app/\(landing\)/components/session/*.tsx | grep -i slot
```

`pass:` هر شش مورد، همه بی مرورگر:
۱. `typecheck` صفر خطا.
۲. `grep -c 'data-atlas-session-slot'` روی HTML ی مهمان ⇒ **۶** (سه نمونه × دو اسلات ⇒ هر دو
   نسخهٔ markup در HTML ی ایستا هست).
۳. `atlas_signed_in` ⇒ حداقل یک تطابق (اسکریپت بوت در HTML هست) و در همان HTML **هیچ** نام
   شخصی نیست.
۴. گرپ متن منفی ⇒ **۰** تطابق در HTML ی مهمان.
۵. هر سه رشتهٔ `zeroSharesInvite`/`reportCta`/`purchaseCta` در `config/landing.ts` هستند و
   `grep -c "TODO(saeed)" apps/etebar/config/landing.ts` ⇒ ≥ ۱.
۶. آخرین دو `grep` نشان دهند نمایش اسلات‌ها فقط از CSS module می‌آید و **هیچ** utility ی display ی
   Tailwind روی اسلات‌ها نیست.

> سناریوهای زنده (اسکلت ⇒ نام، ارتفاع ثابت، دقیقاً یک fetch، دوره‌ی بسته، کوکی کهنه) کار
> **کارت ۰۷** است؛ این کارت آن‌ها را نمی‌سنجد و نباید مدعی شود که سنجیده.
