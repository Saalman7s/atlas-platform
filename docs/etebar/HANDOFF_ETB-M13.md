# HANDOFF — ETB-M13: فیش پرداختی تمام، reconcile ی زیبال، آماده‌ی deploy (۱۴۰۵/۰۸/۱۳)

> شاخه `etb-m11-fixes`، worktree `.claude/worktrees/etb-m11`. push نشد. production هنوز روی `e7358830` (deploy هفتم).
> دسترسی سرور تعاونی: `ssh -F <cfg> tav`، فایل cfg = HANDOFF_ETB-M11 (کپی: `~/.claude/jobs/265126f4/tmp/ssh.cfg`). روال deploy: `docs/core/ops/ETEBAR_ONPREM.md` + جدول deploy هفتم در HANDOFF_ETB-M11.

## کار اول جانشین — deploy هشتم (سعید ۱۴۰۵/۰۸/۱۳ در ETB-M13 گفت «الان deploy کن»؛ این تأیید به سشن ETB-M13 رسید ⇒ **یک AskUserQuestion کوتاه دوباره بپرس**)
- کد: HEAD ی `etb-m11-fixes` (بعد از `09c6935f`). vitest ۲۹۹/۲۹۹، `tsc` صفر (۱۴۰۵/۰۸/۱۳ ۱۳:۴۵).
- migration: `20261103100000_add_share_purchase_payer_card` و `20261103110000_add_share_purchase_gateway_status`. هر دو فقط ستون nullable اضافه می‌کنند.
- 🔴 تغییر داده: `instrumentation.ts` ۳۰ ثانیه بعد از start و بعد هر ۵ دقیقه، خریدهای PENDING ی زیبالِ بیش از ۵ دقیقه را با inquiry می‌بندد. الان ۵ تا هست، از جمله ایزدپناه با trackId `4888905426` که status −1 دارد ⇒ بعد از ۳۰ دقیقه FAILED می‌شود. بعد از deploy لاگ `[zibal-reconcile]` را ببین.
- روال: pg_dump ⇒ `/opt/atlas-stack/backup/...` (`chmod 600`) · `docker tag atlas/etebar:local atlas/etebar:rollback-14050813` · build روی سرور · `up` فقط etebar · دود (`/` `/login` `/register/personnel/step-1` و فیش `/api/shares/purchases/<id>/receipt` برای یک AWAITING_APPROVAL، با کاربر مدیر) · canonical ی ISR را بعد از ~۳ دقیقه بسنج.
- بعد از deploy: ادغام در main در checkout اصلی، `git merge etb-m11-fixes` (fast-forward نیست؛ تنها conflict `docs/core/ops/ledger/sessions.jsonl` است، هر دو طرف را نگه دار) ⇒ حذف worktree و شاخه. تصمیم به PMO-M28 گفته شد.

## چه شد (کارت‌ها: `docs/etebar/tasks/payment-receipt/PACK.md`، سند: `docs/etebar/features/PAYMENT_RECEIPT.md`)
| کارت | کامیت | |
|---|---|---|
| 4b–4e ظاهر فیش | `b83a2c5a` `17f5fc02` `3ca3848f` `88eb54dd` `c69ac5db` | برچسب‌ها flush (x=772)، وسط‌چینی عمومی با `measureRightGap` (اندازه‌گیری جوهر داخل کپی درخت flex)، لوگو ۲×، ارتفاع از محتوا. رندر ~۲ ثانیه (هدف <۱ ثانیه نرسید: دو رندر کامل). PNG ها را سعید دید (`$CLAUDE_JOB_DIR/tmp/final*.png`) |
| 08 کارمزد فقط از تنظیمات | `9a6fc175` | پاسخ سعید Q7 |
| 09+9b `gatewayStatus` | `d6827862`…`09354f76`، `f7839bea` | فقط کد callback؛ URL با `code` می‌رود، نه متن؛ نگاشت در `lib/zibal-status.ts` |
| 10 آیکون فیش برای PAID | `d205ec8a` | پاسخ سعید Q9: آیکون، بی متن |
| 11+11b reconcile ی ۵دقیقه‌ای | `767bc85c` `5d735855` `d79f3793` `fdc91736` | سعید: «هر ۵ دقیقه تا به نتیجه برسد». گارد درون‌پروسه‌ای (قفل session advisory روی pool نشت می‌کرد ⇒ حذف شد). finalize مشترک با callback |
| 07 سند | `09c6935f` | |

## بسته‌شده
- لغوهای status 3: تشخیص سعید «مشکل کارت پرداخت‌کننده» (از PMO-M27). دنبالش نرو.
- ایزدپناه: پرداخت نکرده (inquiry status −1)، چیزی برای تأیید نیست؛ reconcile می‌بندد.
- worktree های `etb-m9` و `etb-m9-ui` حذف شدند (ancestor بودند).
- ETB-M11 با `claude stop` بسته شد.

## باز
1. `ETEBAR_SMS_SHARE_PAID_TEMPLATE_ID` هنوز خالی است.
2. ۱۴ خرید AWAITING_APPROVAL منتظر تأیید مدیر تعاونی‌اند. کار آن‌هاست، نه کار ما.
3. سرعت فیش (~۲ ثانیه): اگر لازم شد، cache ی PNG برای هر خرید PAID (تغییرناپذیر).
