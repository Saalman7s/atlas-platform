---
عنوان: تحویل ETB-M7 ⇒ ETB-M8 (مدیر اعتبار، tech01)
تاریخ: 1405-08-09 (2026-10-30)
شاخه: etebar/etb-m7 (روی shared) · worktree: .claude/worktrees/etb-m7
---

# تحویل ETB-M7

## انجام‌شده (sha)

**registration-v2** — کارت‌های ۰۰ تا ۰۸ ✅ · ۰۹ (e2e) و ۱۰ (docs) مانده
| کارت | sha |
|---|---|
| ۰۰ ممیزی (علت «پیدا نشدن» production = جستجوی خام `personnelCode`) | `655ff67a` |
| ۰۱ اسکیما `RegistrationApprovalStatus` + migration افزایشی (روی dev اعمال شد) | `8f3bfd88` |
| ۰۲ API سه‌فیلدی، `NOT_IN_ROSTER`، احراز همیشه enforce | `8942d5b5` |
| ۰۳ تنظیم `registration.allowOffRoster`/`offRosterApproval` | `550f7657` |
| ۰۴ UI سه‌فیلدی، حذف صفحه‌های retired | `6837c977` |
| ۰۵ ورود رمز-اول؛ فیلتر `otp` روی `.options.id` (نه `.id`) | `a1191bab` `a975ca92` |
| ۰۶ خارج از فهرست + گیت ورود PENDING/REJECTED با یادداشت مدیر | `133fc3ba` |
| ۰۷ صف تأیید مدیر + دو پیامک رد/تأیید (env، متغیر `NAME`,`TENANT`) | `92065678` |
| ۰۸ حذف routeهای مرده (+ `register/actions.ts`) | `44785003` |

**landing-session** — ۰۰ `95fb8a18` · ۰۱ `24734fa1` + `724bc22f` (`purchaseAwaitingApproval`) · ۰۲ `ab0beee4` (`/` = ○ با revalidate 300) · ۰۳ `436ee46e`. مانده: ۰۴، ۰۵، ۰۶، ۰۷.

**credit-module-toggle** (بسته‌ی تازه، معمار `5d536227`) — کارت ۰۰ ✅ `4c02f502` (تنظیم `creditModule.enabled`، `isCreditLockedFor`، ۲۳۱/۲۳۱ تست، typecheck صفر). یادداشت: grep ی پذیرش #۴ کارت ۰۰ ۹ تطابق قدیمی بی‌ربط (users/logs) دارد — باریک‌ترش کن، شکست نیست.

**my-shares-v2** — فقط بریف + پاسخ سعید (`c60a8dcd`)؛ کارت ندارد.

اسناد: `ad8d62c0` (مسیر کارت‌ها ⇒ etb-m7) · پاسخ‌های سعید در انتهای هر PACK.

## تصمیم‌های انسان (۱۴۰۵/۰۸/۰۹، نقل کامل در PACKها)
- **سعید: «همه کارها را بکنیم و تست کنیم روی dev و یکباره deploy بشه»** — یعنی registration-v2 + landing-session + credit-module-toggle + my-shares-v2، بعد یک deploy.
- **تست مرورگری فقط یک بار، یکپارچه، آخر کار** (محدودیت توکن). دستیارها پس از هر کارت تست مرورگری نمی‌گیرند؛ impl-verify پس از هر کارت هم حذف شد. (حافظه: `no-per-card-browser-tests`)
- **deploy:** کلید SSH ی سرور تعاونی روی tech01 نیست ⇒ «پرامپت را بده که بدم به یکی از حساب‌های روی یوزر saeed». پرامپت باید شامل باشد: build ⇒ save|ssh|load ⇒ بکاپ DB + tag rollback ⇒ up ⇒ دود ⇒ تست عضو واقعی ⇒ بازگردانی.
- **تست production با مدیرعامل:** «مدیرعامل اکی هست و پیامک هم بهش بره مشکلی نداره، خودت از دیتابیس بخون» (OTP از جدول OTP ی production). **تا درگاه زیبال، بی پرداخت.** بازگردانی: **بکاپ ردیف‌ها + بازنشانی** (Personnel/User/Share پیش از تست؛ پس از تست بازنشانی و حذف ردیف‌های تازه‌ی OTP/IdentityCheck/SharePurchase؛ diff با بکاپ گزارش شود). هر ثبت‌نام = یک استعلام واقعی زحل.
- **لندینگ:** گزارش تعاونی ⇒ `/dashboard` · جمله‌ی ۰ سهم = «ب» · خرید در انتظار ⇒ یک خط خنثی.
- **اعتبار خاموش:** فقط SUPER_ADMIN باز · قفل شامل فروشگاه/تأمین‌کننده، قرارداد، تبلیغات هم · درخواست بی‌جواب ⇒ «پیگیری درخواست اعتبار» · صفحه‌های اعتبار عضو = فاز بعدی جدا · متن «به‌زودی» تأیید شد.
- **سهام من:** تأیید اطلاعات = خود عضو همان لحظه ⇒ درگاه · اصلاح کد ملی فقط رکورد بی‌احراز · تأیید یک بار تا ویرایش بعدی.
- **قالب‌های پیامک:** سعید شماره‌ها را می‌دهد؛ جایگاه env آماده است (`apps/etebar/.env.example:40-53`). چهار قالب منتظر شماره: SHARE_PAID (`NAME,AMOUNT,QUANTITY`) · SHARE_APPROVED (`NAME,QUANTITY,TOTAL,MEMBERSHIP`) · REGISTRATION_REJECTED/APPROVED (`NAME,TENANT`).

## کار باز به ترتیب (همه dev)
1. ردیف‌های وضعیت PACKها را به‌روز کن (reg-v2 ۰۷ `92065678`، ۰۸ `44785003`؛ landing ۰۱ `24734fa1`+`724bc22f`، ۰۰ `95fb8a18`، ۰۲ `ab0beee4`، ۰۳ `436ee46e`؛ credit ۰۰ `4c02f502`).
2. registration-v2 کارت ۰۹ (e2e؛ `flow.mjs`/`deadline.mjs` هنوز `login-otp/send` حذف‌شده و `mode:'CODE'` را می‌زنند) ⇒ ۱۰ (docs).
3. landing-session ۰۴ ⇒ ۰۵ ⇒ ۰۶ (کارت ۰۴ اصلاح‌شده‌ی معمار + پاسخ‌های بالا؛ `TODO(saeed)` جمله را با «ب» جایگزین کن).
4. credit-module-toggle ۰۱…۰۶ (۰۵ پس از landing ۰۴/۰۵).
5. my-shares-v2: بریف ⇒ impl-architect ⇒ کارت‌ها.
6. **یک تست مرورگری یکپارچه** (landing ۰۷ + credit ۰۷ + registration + my-shares) روی dev.
7. پرامپت deploy برای سشن saeed (بالا) + PR از `fork` به `atlas-programming/atlas-platform` main. deploy فقط با تأیید سعید (که داده: «یکباره deploy بشه» — پس از سبز شدن dev).

## تله‌ها
- سرور dev ۴۱۰۰ از **همین worktree ی etb-m7** است (mock). ۴۱۰۱ مال bazaar — نکش. `next build` کارت‌ها `.next` را با dev مشترک دارد؛ کارت ۰۲ لندینگ dev را بست و دوباره بالا آورد (دستور در `PACK.md` لندینگ).
- چند agent هم‌زمان در یک worktree: همیشه `git commit -- <paths>`. **حادثه‌ی ETB-M7:** agent کارت ۰۱ لندینگ با `git add` فایل‌های دیگران را جارو کرد و بعد `git reset --soft HEAD~1` زد ⇒ کامیت `d02730e9` (پاسخ‌های سعید) یتیم شد؛ محتوایش در HEAD سالم ماند (سنجیده). در پرامپت worker صریحاً بنویس: **`reset`/`rebase`/`amend` ممنوع**، و بیش از ۲–۳ agent کامیت‌کننده را هم‌زمان نفرست.
- agentها به سقف نوبت (۳۰/۱۰۰) می‌خورند — پیش از فرض «ناتمام»، `git log` را ببین.
- `typecheck` اعتبار در لحظه‌ی تحویل: فقط وابسته به کارت ۰۰ اعتبار در جریان بود؛ دوباره بسنج.
- `ledger.sh` = `scripts/ops/ledger.sh` (در PATH نیست).
- test-data.md هرگز چاپ نشود. زحل واقعی در dev هرگز.
