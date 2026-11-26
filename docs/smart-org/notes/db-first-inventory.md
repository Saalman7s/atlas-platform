# نقشهٔ وضع موجود — دیتابیسی‌کردن روال‌ها (SMO-M70)

> یک صفحه، برای گفت‌وگو با سعید. ستون آخر = حکم پیشنهادی، نه تصمیم.
> منابع: کاوش ۱۴۰۵/۰۹/۰۵ (SMO-M70 + SMA-M1) + `docs/core/ops/TASK_MANAGEMENT.md` §۲–۴.

| # | روال | امروز کجاست (حجم) | معادل در DB / پنل smart-org / ERP | حکم | شکاف اصلی |
|---|---|---|---|---|---|
| ۱ | **پیام بین سشن‌ها و نقش‌ها** | `/srv/agent-mail/<ROLE>/{inbox,read}.jsonl` + `seq` — ۲۰ نقش، ۱۹۲KB، ۸۶۶ ارسال/۲۴ روز، ~۹٫۱٪ مصرف ناوگان | **هیچ.** `ChatConversation/ChatMessage` چت AI است، `MessengerLink` ربات بله/ایتا | **دیتابیسی** (`msg.py` فقط backend عوض کند) | `AgentMessage`(seq,fromRole,fromSession,toRole,subject,body,urgent) + `AgentMessageRead`؛ نقش ≠ Membership |
| ۱-ب | **نشانی و ثبت نقش** | `ledger/roles.json` + `bin/user-roles` + `role_addr.py` + کش `register` — چهار جای موازی | هیچ | **دیتابیسی** | `AgentRole`(code,nameFa,unit,station,readers[],activeSessionId) مرجع واحد msg/PMO/پنل |
| ۲ | **کارتابل نقش‌ها** | `aatilis_ops/سازمان/*/کارتابل.md` — ۷ نقش، ۸۱۵ خط، ویرایش دستی + بایگانی ماهانه | **هیچ.** `Task` ی ERP جای کار اپ است، نه کار بین‌سازمانی | **دیتابیسی**؛ md به خروجی تولیدشده تبدیل شود | WorkItem/RoleInbox: وضعیت «منتظر سعید»، منبع (اپ/سازمان)، تاریخچه |
| ۳ | **دفتر نوبت‌ها** | `scripts/ops/ledger.sh` → `sessions.jsonl` ۸۳۲ ردیف + `modules.jsonl` ۷۸ ردیف (append-only) | `Task` ERP + `atlas_session_code`؛ پل claim/add-session → Comment و Timesheet ERPNext | jsonl **لاگ ممیزی بماند**، وضعیت **روتین از DB** | claim/close به‌عنوان ردیف DB با FK؛ تجمیع هزینه/کانتکس/کامیت |
| ۴ | **دفتر پختگی ماژول‌ها** | `modules.jsonl` (۷۸ ردیف، لایهٔ هر app×module) | هیچ | **فایل بماند** (متادیتای مهندسی) | فقط نمای خواندنی در پنل |
| ۵ | **تسک و کارت پروژه** | ۴۵۴ فایل کارت + `PACK.md` + ۱۲ `ROADMAP.md` | ERPNext `Project`/`Task`/`Timesheet`؛ UI «پروژه‌ها» (`lib/pm/tasks.ts` منبع حقیقت ERP؛ مدل `Task` محلی Prisma **۰ مصرف**) | جزئیات فنی **فایل بماند**؛ وضعیت **ERP** | import موجی انجام نشده؛ مدل `Task` محلی: حذف یا کش؟ |
| ۶ | **HANDOFF جانشین** | `docs/*/tasks/<phase>/HANDOFF.md` — ۲۱ فایل | هیچ؛ فقط یک خط لینک در `Task.description` | **فایل بماند** (یادداشت فنی Claude) | لینک دوطرفه DB ↔ فایل |
| ۷ | **درس‌ها / حافظهٔ سازمانی** | `سازمان/*/درس‌ها.md` (۶ فایل) + `memory/` | هیچ | **فایل بماند** + نمایهٔ جستجو | فقط embedding برای `ask.py`، نه جدول |
| ۸ | **دفتر شمارهٔ اسناد** | `دفتر-شماره-اسناد.md` (۵۲ ردیف، از ۱۱۰) + `tools/contract-number` | `DocumentNumberSequence` (per-workspace، `lastSeq=109` — هم‌خوان) ولی **۰ مصرف**؛ کل ماژول سند پیاده نشده | **روتین شود (DB)**؛ مدیا و امضا MinIO/فایل | دفتر امروز سراسری شرکت = یک workspace؛ `Document.archivePath/hash` برای نسخهٔ امضاشده |
| ۹ | **سند قطعی و امضاشده** | فایل + PDF در `aatilis_ops/اسناد/…` (آرشیو) | `Document`/`DocumentRevision`/`Attachment`/`DocumentParty` | **فایل بماند** (آرشیو) + رکورد DB با مسیر و هش | آپلود/هش/وضعیت امضا؛ پیوند شمارهٔ سند ۸ |
| ۱۰ | **گزارش روزانه و ارزیابی پرسنل** | `تیم/_قالب‌ها/قالب-گزارش-روزانه.md`؛ عملاً ۳ فایل در `یادداشت‌ها/روزانه` | `Timesheet` هست (از ERP، در پنل)؛ گزارش/ارزیابی هیچ | **دیتابیسی + روتین** (یادآور روزانه) | DailyReport/Eval؛ اتصال به Membership و Timesheet |
| ۱۱ | **جلسه و صورت‌جلسه** | دستی/پراکنده | `Meeting`/`MeetingItem`/`MeetingLiveSegment`/`MeetingSuggestion` (پنل دارد) | **دیتابیسی (هست)** — فقط استفاده شود | خروجی جلسه → WorkItem (ردیف ۲) و Task |
| ۱۲ | **اعلان** | پیام دستی بله/تلگرام | `Notification` با `deliveredVia` (in-app/sms/bale/eitaa) | **روتین شود** | تولید خودکار از WorkItem/Task/Document |

**اتصال ERP امروز:** `ErpSiteLink` (per-workspace: baseUrl، کلید provisioner، secret webhook) + `ErpUserLink` (per-membership: کلید API جدا) ⇒ پروژه/تسک/تایم‌شیت/webhook برای **انسان**. پل ledger↔ERPNext (کارت ۱۸–۲۱): Comment هنگام claim، Timesheet هنگام add-session — عملاً مرده: **۴ از ۸۳۲ ردیف** `erp_task` دارند و اعتبارش از `~/.config/atlas/erpnext.env` می‌آید، نه `ErpUserLink`.
**پوشش ندارد:** هویت agent/نقش در ERP (سشن Membership نیست)، صندوق پیام، تصمیم/«منتظر سعید»، نوبتِ بی‌تسک، شمارهٔ سند در ERP، گزارش روزانه.
**تصمیم باز:** کاربر سرویس مشترک `atlas-manager` یا کلید به‌ازای هر session code (پرسش ۳ در `TASK_MANAGEMENT.md` §۷).

**سه چیزی که از همین جدول روشن است**
- خط سرخ آرشیو فقط دو جاست: سند امضاشده (۹) و لاگ ممیزی نوبت (۳). بقیه می‌توانند منبع حقیقت DB باشند و فایلشان خروجی تولیدشده یا آرشیوِ بسته.
- بزرگ‌ترین صرفهٔ توکن در ۱ و ۲ است: پیام و کارتابل امروز هم هزینهٔ حمل دارند و هم نوبت تازه باز می‌کنند؛ DB + پنل، خواندن را pull و درجا می‌کند (§۱ DESIGN agent-mail: ۳–۵٪ فقط از pull پیام).
- دو مدل DB از قبل هست و استفاده نمی‌شود (`DocumentNumberSequence`، `Task` محلی) — قبل از ساختن مدل تازه، تعیین تکلیف این دو. `apps/smart-org/prisma/schema.prisma` هم از core عقب افتاده (`Membership.pmManager` ندارد) — کپی کهنه.
- ترتیب پیشنهادی اجرا: `AgentRole` → `AgentMessage` (backend `msg.py`) → `AgentSession` (backend `ledger.sh`) → کارتابل/`OrgDecision` → `DocumentNumber` → `DailyReport`؛ CLIها رابط می‌مانند ⇒ پرامپت و رفتار agentها عوض نمی‌شود.
