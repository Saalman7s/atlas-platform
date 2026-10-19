# ONB-M1 — سنجش آماده‌بودن محیط tech01 (emp04)

تاریخ: ۱۴۰۵/۰۷/۲۷ (2026-10-19) · شاخه‌ی `tech04/onb-m1` · سنجش با `impl-scout` (فقط‌خواندنی)

## نتیجه: ۲۸ از ۲۹ مورد سالم؛ هیچ چیزی root نمی‌خواهد

| حوزه | وضعیت |
|---|---|
| `~/.claude/CLAUDE.md`، `settings.json` (`bypassPermissions`) | ✅ |
| هویت گیت (`Hadi Erfanian (tech01)`) و remoteهای `origin`/`fork`/`shared` در هر دو مخزن | ✅ |
| `ls-remote` روی origin، fork، shared | ✅ (شکست ۱۵ثانیه‌ای روز اول ORG-M2 دیگر نیست) |
| SSH: `paayegah.ir` → `192.168.2.9:2223`؛ کلید ۶۰۰ | ✅ |
| توکن گیتیا (۶۰۰) و API = ۲۰۰ | ✅ |
| docker rootless، `atlas-dc`، `ports.override.yml` | ✅ |
| Nexus = ۲۰۰؛ node v24؛ pnpm 11.5 | ✅ |
| agentها و ابزار ops (symlink)، `role_addr.py`، `digest.py` | ✅ |
| `claude-daemon.service` فعال؛ CLI 2.1.303 | ✅ |
| `/srv/handoff/tech01/` | ✅ |
| شبکه: گیتیا و اینترنت باز | ✅ |
| `aatilis_ops/tools/claude-sessions` | ❌ در `~/projects` نیست (مخزن `aatilis_ops` روی این ماشین کلون نشده) |

## یافته‌ها و اقدام

1. **`aatilis_ops` کلون نیست.** `role_addr.py` و `digest.py` از `~/.local/bin` در دسترس‌اند، پس کار نمی‌ایستد؛ ولی مسیری که پرامپت ONB می‌گوید وجود ندارد. تصمیم: نیازی به کلون نیست مگر PMO بخواهد.
2. **`role_addr.py PMO`:** «نوبت زنده‌ای از PMO نیست» — PMO زیر کاربر saeed است؛ ارتباط فقط از راه گزارش در `docs/` + شاخه‌ی `shared`.
3. **نگهبان خودبرخوردی `ledger.sh`** («could not determine own id») علتش در این سشن: `session-report.sh --self` تاریخچه‌ی cwd ی worktree را نمی‌یابد (پوشه‌ی پروژه‌ی Claude برای مسیر worktree ساخته نمی‌شود). پس در سشن‌های worktree‌دار این نگهبان خاموش است و `ledger.sh open` را باید با چشم خواند. حل ریشه‌ای کار CORE است (`scripts/ops/`)، نه ONB.
4. **ردیف‌های باز بیات:** `ORG-M2` بسته شد (جانشین ONB-M1). `ORG-M1` هنوز STALE است (۶٫۵ روز) — مال ORG است، دست نزدم؛ پیشنهاد: PMO/ORG ببندد.
5. **سشن تکراری متوقف:** `7a54abec` هم‌عنوان «ONB-M1» با state=`stopped` هست (تلاش قبلی ساخت). بی‌خطر؛ ردیف دفتر یکی است.
6. **سشن‌های دیگر:** `BZR-M17` (7245dfe2) در حال کار است و `CRM-M1` done؛ طبق بریف به آن‌ها دست نزدم. سشن‌های کاربر یونیکس `tech04` (مثلاً vakil-yar که `blocked` است) در `claude agents` دیده می‌شوند اما دامنه‌ی ONB نیستند — فقط گزارش.

## هنوز بررسی‌نشده (دامنه‌ی ONB، نوبت بعد)

- «جواب سؤال‌های راه‌اندازی» عرفانیان: بریف هیچ سؤال باز نام نبرده؛ از `ef022d8a` و `af7af29f` با `digest.py <id> --tail 10` فهرست سؤال‌های بی‌پاسخ استخراج شود.
- اجرای واقعی `atlas-dc up -d db redis minio` و `PORT=4100 pnpm dev:etebar` (سنجش زنده، با `impl-verify`).
- اختلاف `main` محلی با `shared/main` (۹ کامیت محلی) — مالک: saeed/CORE.

## ممنوعیت‌ها رعایت شد
push نشد · production لمس نشد · کانتینر/میزبان تغییر نکرد · سشن BZR/CRM دست نخورد.
