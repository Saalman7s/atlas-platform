# HANDOFF — ETB-M11: سلامت production تعاونی + قفل زحل (۱۴۰۵/۰۸/۱۲)

> شاخه‌ی `etb-m11-fixes` (از `etb-m9-phase-b@18829a59`)، worktree `.claude/worktrees/etb-m11`. push نشد.
> دسترسی: `ssh` به `188.210.79.208:2082` کاربر `atlas`، `HostKeyAlias [192.168.100.70]:2082`، کلید `claude_agent_ed25519`
> (alias های `tavonigas-*` روی dev نیستند؛ کلید روی pve1 `10.0.0.5` پذیرفته نیست ⇒ سنجش میزبان Proxmox نشد).

## سلامت (۱۴۰۵/۰۸/۱۲ ۱۰:۴۰)

| | |
|---|---|
| LXC 201 `tavoni` | ۴ هسته، ۴GB رم (۳.۴GB available)، swap ۱۴۳/۱۰۲۴MB، load ۰.۲۵، دیسک ۸.۲/۴۰GB، PSI حافظه/CPU صفر، uptime ۳۶ روز |
| کانتینرها | etebar ۳۳۸MB، minio ۱۸۰، bazaar ۱۶۶، postgres ۳۳، redis ۲ — بی سقف حافظه، `restart: always` |
| بار ۴۸ساعت | اوج ۱۱۳ درخواست/دقیقه (همه‌ی سایت‌ها)، اوج ساعتی ۱۵۵۲. postgres ۹/۱۰۰ اتصال، `shared_buffers` ۱۲۸MB |
| زحل | شاهکار p50 ۲.۰s (max ۸.۲s)، ثبت احوال p50 ۳.۱s (max ۱۴.۷s)؛ timeout ۲۰s، بی retry (عمدی — هر فراخوانی پولی است) |

ظرفیت برای بار فعلی چند ده برابر کافی است؛ تغییر پیکربندی پیشنهاد نشد. گلوگاه بالقوه فقط زمان پاسخ زحل است (فراخوانی async، پروسه را نمی‌بندد).

## قطعی شارژ زحل

- `INSUFFICIENT_CREDIT`: ۱۴۰۵/۰۸/۱۱ ۱۹:۲۱ تا ۱۴۰۵/۰۸/۱۲ ۰۹:۴۲ (تهران) — ۱۵۷ ردیف `PROVIDER_ERROR`، همه `REGISTER`، ۳۵ کد ملی؛ ۳۴ `SKIPPED_RATE_LIMIT`.
- بعد از شارژ: ۱۰:۲۰ یک احراز کامل `MATCHED` (شاهکار + ثبت احوال).
- **کش/قفل:** فقط rate-limit (۱۰ فراخوانی/۲۴ساعت) — خطاهای شارژ شمرده می‌شدند ⇒ ۷ نفر کاملاً قفل، ۲۸ نفر سهمیه‌ی کم. هیچ snapshot/`identityReviewStatus` خراب نشد (همه `NONE`)، redis درگیر نیست.
- اصلاح `effa8b00`: `PROVIDER_SIDE_FAULT_CODES` (`INSUFFICIENT_CREDIT`/`UNAUTHORIZED`/`FORBIDDEN`) از شمارش حذف شد. داده دست نخورد.
  بعد از دیپلوی: قفل‌شده ۰، بیشترین شمار ۳.

## deploy هفتم — `e7358830` (۱۴۰۵/۰۸/۱۲ ۱۱:۰۵، تأیید سعید)

| | |
|---|---|
| کد | `18829a59` + `effa8b00` (rate-limit) + `e7358830` (`@atlas/s3` مقدار metadata را `encodeURIComponent` می‌کند — آپلود با نام فارسی ۲۰ از ۲۴ بار ۵۰۰ می‌داد؛ vakil-yar هم همین باگ را داشت) |
| تست | vitest etebar ۲۶۴/۲۶۴؛ رشته‌ی فهرست کدها در bundle ایمیج تازه هست، در قبلی نیست |
| بکاپ | `/opt/atlas-stack/backup/etebar-deploy-14050808/etebar_db-pre-etbm11-20261103T0735Z.dump` (۴۴۸K، `600`) |
| برگشت | `docker tag atlas/etebar:rollback-14050812 atlas/etebar:local` + همان `up` (= `f53a38f8`؛ بی migration) |
| دود | healthy، `/` `/login` `/register/personnel/step-1` 200؛ بقیه‌ی کانتینرها دست‌نخورده |

## «پرداخت انجام نمی‌شود» — بررسی ۱۴۰۵/۰۸/۱۲ عصر (خواندنی، بی تغییر)

استعلام `inquiry` زیبال (فقط‌خواندنی، از داخل کانتینر با merchant خودش؛ اسکریپت `$CLAUDE_JOB_DIR/tmp/inq.js` بازنویسی‌پذیر) برای همه‌ی خریدهای ۳ روز اخیر:
- ۱۴ `FAILED` ⇒ همه **`status=3` = لغو در صفحه‌ی بانک**؛ ۳ `PENDING` ⇒ `status=-1` (رها شده). **هیچ پولی کسر نشده که سهم نخورده باشد** (هیچ ۱/۲).
- ۷ `AWAITING_APPROVAL` امروز ⇒ `status=1`، پرداخت سالم است. از ۸ نفر ناموفق، ۶ نفر بعداً موفق شدند.
- **ظن اصلی:** ما `20,500,000` ریال می‌فرستیم، زیبال **`20,928,000`** می‌گیرد (کارمزد زیبال ~۲.۱٪ به پرداخت‌کننده — تنظیم پنل زیبال). عضو در بانک ۲٬۰۹۲٬۸۰۰ تومان می‌بیند، نه ۲٬۰۵۰٬۰۰۰ ⇒ احتمالاً لغو می‌کند. فیش هم باید با پیامک بانک یکی باشد.
- کد علت ناموفقی زیبال (`status`) را نه ذخیره می‌کند نه لاگ ⇒ پیشنهاد: ذخیره‌ی `status` callback و پیام دقیق به کاربر.
- ~~ظن کارمزد زیبال~~ **رد شد — پاسخ سعید ۱۴۰۵/۰۸/۱۲:** «کارمزد صدور ۹۲٬۸۰۰ تومان است؛ ۵۰ هزار مال قدیم بود. کارمزد تراکنش زیبال از واریزی زیبال به تعاونی کم می‌شود.»
  production `SystemSetting shares.issuanceFee = 928000` ⇒ `20,000,000 + 928,000 = 20,928,000` = دقیقاً همان که زیبال گرفت. سایت و درگاه یک عدد نشان می‌دهند؛ عدم تطابقی نیست.
  هارد‌کد ۵۰ هزار در UI **نیست** (دیالوگ خرید، کارت سهام و `purchase/route.ts` همه از `shareSettings.issuanceFee`). فقط پیش‌فرض‌ها قدیمی‌اند — کار جانشین (کوچک): `lib/constants/settings.ts:19` (`value: '500000'`)، `lib/utils/shares.ts:14` (`DEFAULT_SHARE_ISSUANCE_FEE_RIAL = 500_000`، fallback کارت سهام)، و fixture ی `scripts/receipt-preview.ts` ⇒ `928_000` (با پرسش از سعید که پیش‌فرض باشد یا فقط تنظیمات).
  ⇒ علت لغوها هنوز نامعلوم است (`status=3` یعنی کاربر در صفحه‌ی بانک لغو زد یا نشست بانک منقضی شد). پیشنهاد: ذخیره‌ی `status` ی callback زیبال روی `SharePurchase` تا الگو دیده شود (رمز پویا؟ سقف روزانه‌ی کارت؟).

## DNS — ۱۴۰۵/۰۸/۱۲

LXC: `/etc/resolv.conf` = شکن `178.22.122.101`، `185.51.200.1` + روتر `192.168.100.1` (فایل ثابت، بی `systemd-resolved`، بی `.pve-ignore`). zibal/zohal/sms.ir/tavonigas ~۴۵ms، درست (Arvan). داخل کانتینر: `127.0.0.11`، db/redis/minio ۰ms. عمومی: `tavonigas.ir`/`www` ⇒ Arvan، NS arvancdn. `etebar.tavonigas.ir` رکورد ندارد (نام قدیمی). میزبان pve1 سنجیده نشد (کلید روی `10.0.0.5` رد می‌شود).

## فیش پرداختی — وضع

شاخه `etb-m11-fixes`: کارت ۰۱ `731caae1`، ۰۲ `a80bf3c9` (migration `add_share_purchase_payer_card` **ساخته، اجرا نشده** — deploy بعدی migration دارد)، ۰۳ `76c8ac57`+`dd2529a8`، ۰۴ `1a650ca1`، ۰۵ `7c21431d`، ۰۶ `09ebc2fd`، اصلاح ظاهر WIP `3481e897`.
- ظاهر: نمونه‌ی اول ۷ ایراد داشت (واحد سمت اشتباه عدد، ستون برچسب نامرتب، نوار برند ریز، لبه‌ی پاره نامرئی، ۴۰٪ بوم خالی، لوگوی کوچک). `3481e897` بندهای ۱، ۳، ۴، ۵ را **نوشته ولی چشمی تأیید نشده** (رندر `$CLAUDE_JOB_DIR/tmp/r2.png`). مانده: ارتفاع بوم متناسب با شمار ردیف‌ها (`PAGE_HEIGHT` ثابت ۱۵۲۰)، لوگو ۲ برابر، fixture بی کارت/PAID در `scripts/receipt-preview.ts`. رندر: `cd apps/etebar && ./node_modules/.bin/tsx scripts/receipt-preview.ts <png>` (۱.۵ ثانیه).
- ۴ worker پشت سر هم با قطعی API/stream افتادند (نه کد) — کار ظاهر را با Edit های کوچک و کامیت WIP جلو ببرید.
- کمبود کارت ۰۶: دکمه‌ی مدیر فقط در جدول «منتظر تأیید»؛ برای خرید `PAID` مدیر دکمه ندارد (`shares-table` شناسه‌ی خرید ندارد).
- کارت ۰۷ (سند + index) اجرا نشده. بعد: تست سعید، تأیید دیپلوی با migration.

## باز

1. **فیش پرداختی تصویری** — بالا؛ PACK در `docs/etebar/tasks/payment-receipt/PACK.md`.
2. `Failed to find Server Action "x"` (۲ بار) — تب‌های باز از build قبلی؛ بی‌خطر.
3. `ETEBAR_SMS_SHARE_PAID_TEMPLATE_ID` هنوز خالی (لاگ `skip paid SMS`).
4. main: این شاخه روی `etb-m9-phase-b` است؛ ادغام با همان روال HANDOFF_ETB-M9 بند ۵.
