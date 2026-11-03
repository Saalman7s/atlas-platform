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

## باز

1. **فیش پرداختی تصویری** (درخواست سعید ۱۴۰۵/۰۸/۱۲) — PACK در `docs/etebar/tasks/payment-receipt/PACK.md`.
2. `Failed to find Server Action "x"` (۲ بار) — تب‌های باز از build قبلی؛ بی‌خطر.
3. `ETEBAR_SMS_SHARE_PAID_TEMPLATE_ID` هنوز خالی (لاگ `skip paid SMS`).
4. main: این شاخه روی `etb-m9-phase-b` است؛ ادغام با همان روال HANDOFF_ETB-M9 بند ۵.
