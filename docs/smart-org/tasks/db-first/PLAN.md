# برنامهٔ اجرا — دیتابیسی‌کردن روال‌ها (SMO-M70)

> پایه: [`معماری-روال‌های-ساختاریافته.md`](../../../../aatilis_ops/اسناد/فنی/سازمان%20هوشمند/docs/02-architecture/معماری-روال‌های-ساختاریافته.md)
> (۲۵ تصمیم سعید، ۱۴۰۵/۰۹/۰۵). نقشهٔ وضع موجود: [`notes/db-first-inventory.md`](../../notes/db-first-inventory.md).
> تاریخ شروع: ۱۴۰۵/۰۹/۰۶. هر فاز = یک مدیر، هر کارت = یک کارگر `impl-*`.

**قاعدهٔ مشترک همهٔ کارت‌ها:** CLIها (`ledger.sh`، `msg.py`، `task-find`) رابط امروز را نگه می‌دارند؛ فقط پشتشان عوض می‌شود.
سرویس در دسترس نبود ⇒ صف فایلی محلی + همگام‌سازی بعدی (نوبت مدیر نباید به‌خاطر ERP بشکند).

## فاز ۰ — پایهٔ ERP (مهلت ۱۴۰۵/۰۹/۱۲)

وضع سنجیده‌شده: `erp.aatilis.ir` (192.168.2.9:8084) با frappe 16.31 / erpnext 16.32 / hrms 16.16 /
helpdesk 1.29 / crm / lms / raven نصب است. **Wiki و Insights نیستند.**

| # | کارت | مالک | معیار پذیرش |
|---|---|---|---|
| ۰-۱ | `apps.json` + Containerfile ی `erpnext-full:v16` به aatilis_ops برگردد (امروز فقط tar ایمیج هست) | CORE | بیلد تازه از صفر روی server01 سبز؛ اپ‌های §۴ در فهرست |
| ۰-۲ | نصب `frappe_wiki` و `insights` روی bench ی erp-dev (app در بیلد ۰-۱) | impl-erp | `bench list-apps` هر دو را دارد؛ Wiki و Insights با ادمین باز می‌شوند |
| ۰-۳ | app ی `smart_org` v0.1: Custom Field های مصرف AI روی Timesheet Detail و rollup روی Task، Activity Type ها (`Agent Session`، `انتظار مشتری`)، کاربر ربات هر نقش (User+Employee)، Company ها (اطلس/شبک/یوزیفای/آوین)، fixture ی tenant | impl-erp | `bench migrate` سالم؛ یک Task نمونه rollup را نشان می‌دهد؛ `installed_apps` شامل smart_org |
| ۰-۴ | `jalali_shamsi_datepicker` روی v16 بالا بیاید + autoname `YYYYMM###` شمسی برای Contract | impl-erp | روی erp-dev یک Contract شمارهٔ ۱۴۰۵۰۹۱۱۰ به بالا می‌گیرد؛ بقیهٔ Doctype ها دست‌نخورده |
| ۰-۵ | سنجش MCP (Frappe Assistant Core) در برابر CLI: ۵ پرسش یکسان، هزینهٔ ثابت تعریف ابزار هم شمرده شود | SMO-M70 | جدول عددی در `TOKEN_ECONOMY.md` §۸؛ تصمیم «MCP یا CLI» ثبت می‌شود |

**دروازهٔ فاز:** اگر ۰-۱ یا ۰-۳ عقب بیفتد، فاز ۱ روی erp-dev با کار دستی جلو می‌رود ولی تحویل ندارد.

## فاز ۱ — نقش، نوبت، کارتابل (مهلت ۱۴۰۵/۰۹/۱۹)

| # | کارت | مالک | معیار پذیرش |
|---|---|---|---|
| ۱-۱ | `AgentRole` در schema ی smart-org (کد، نام، واحد، ایستگاه، خواننده‌ها، سشن فعال، پیوند اختیاری به ERP User) + API؛ منبع واحد `msg.py`/`ledger.sh`/`role_addr.py` | impl-backend | سه ابزار از یک منبع می‌خوانند؛ ردیف‌های `roles.json` و `user-roles` مهاجرت‌شده |
| ۱-۲ | `ledger.sh` روی ERP: `claim` ⇒ Task ی سشن زیر کارت/فاز + Comment؛ `close` ⇒ Timesheet Detail با فیلدهای AI؛ بدون `--task` رفتار امروز | impl-backend | نوبت سنجشی: کد در ledger و Task و Timesheet یکی؛ قطع شبکه ⇒ صف فایلی، بدون خطای مرگبار |
| ۱-۳ | مهاجرت ۸۳۲ ردیف `sessions.jsonl` + ۷۸ `modules.jsonl` (Ollama استخراج، بازبینی عدد/تاریخ با Claude، import idempotent، موج به موج) | impl-data | اجرای دوم ⇒ ۰ تغییر؛ شمارش Task/Timesheet = شمارش ردیف‌های مبدأ |
| ۱-۴ | کارتابل ۷ نقش ⇒ Task با `atlas_role` + ToDo؛ «منتظر سعید/تصمیم» ⇒ ToDo به سعید + Notification پنل | impl-feature | `کارتابل.md` از DB **تولید** می‌شود؛ حلقهٔ پیام (Webhook ⇒ `handleErpEvent`) سنجیده |
| ۱-۵ | `role_bundle(role)` در `smart_org`: بستهٔ JSON فشرده (کار باز، ToDo، Comment آخرین سشن، Wiki مرتبط، روش لازم) | impl-erp | یک درخواست < ۲k توکن برای نقش PMO؛ `CLAUDE.md` فقط راهنمای استفاده |

## فاز ۲ — پیام agentها روی چت (مهلت ۱۴۰۵/۰۹/۲۶)

| # | کارت | مالک | معیار پذیرش |
|---|---|---|---|
| ۲-۱ | مدل چت در smart-org: Conversation/Message (پارتیشن ماهانه، شناسهٔ زمان‌مرتب ULID) + Read؛ رسانه MinIO | impl-backend | migration روی dev؛ درج ۱۰۰k پیام نمونه بدون افت کوئری فهرست |
| ۲-۲ | Centrifugo: compose، config، توکن امضاشده، فقط ترابری | impl-devops | اتصال دو کلاینت و پیام زنده؛ بدون Centrifugo متن‌ها همچنان خواندنی |
| ۲-۳ | API چت (post/list/read/search) + `msg.py` روی آن با fallback فایلی | impl-backend | همان دستورهای امروز `send`/`inbox`/`read` کار می‌کنند |
| ۲-۴ | کانال نقش (`#pmo`…) + thread سشن + انتقال ۸۶۶ پیام موجود agent-mail | impl-data | پیام تازه در کانال نقش دیده می‌شود؛ پیام‌های قدیمی قابل جست‌وجو |

## فاز ۳ — سند و شماره (مهلت ۱۴۰۵/۱۰/۰۳)

| # | کارت | مالک | معیار پذیرش |
|---|---|---|---|
| ۳-۱ | Contract + Naming Series شمسی + Contract Template + فیلد طرف‌های اضافه + `amended_from`؛ مهاجرت ۵۲ ردیف دفتر شماره | impl-erp | شمارهٔ بعدی ادامهٔ شمارندهٔ فعلی دفتر (۱۱۰ به بالا) و یکی با `دفتر-شماره-اسناد.md`؛ اجرای دوم شمارهٔ تازه مصرف نمی‌کند |
| ۳-۲ | حذف `Task`، `Document*`، `DocumentNumberSequence` از smart-org + رفع drift `apps/smart-org/prisma` (نبود `pmManager`) | impl-refactor | `tsc` و build سبز؛ `grep` هیچ مصرفی پیدا نمی‌کند؛ core تنها مرجع schema |

## فاز ۴ — گزارش روزانه، دانش، روش (مهلت ۱۴۰۵/۱۰/۱۰)

| # | کارت | مالک | معیار پذیرش |
|---|---|---|---|
| ۴-۱ | HRMS Daily Work Summary + ورود از ربات بله (app ی Frappe؛ اگر آماده نبود بسازیم و منتشر کنیم) | impl-erp | یک گزارش از بله ثبت و در HRMS دیده می‌شود |
| ۴-۲ | Wiki Space هر نقش؛ درس‌ها و HANDOFF ⇒ صفحهٔ Wiki + Comment روی Task ی سشن (۲۱ HANDOFF، ۶ درس‌ها) | impl-data | هر HANDOFF یک Task ی سشن با Comment دارد؛ جست‌وجوی Wiki جواب می‌دهد |
| ۴-۳ | روش‌ها ⇒ Quality Procedure نسخه‌دار؛ شرح وظایف ⇒ Designation + Department | impl-erp | نسخهٔ تأییدشده در ERP، فایل فقط آرشیو |

## فاز ۵ — مشتری (مهلت ۱۴۰۵/۱۰/۱۷، مشروط به سنجش)

| # | کارت | معیار پذیرش |
|---|---|---|
| ۵-۱ | سنجش دریافت پیام گروه در بله و روبیکا (SHB-M9 فقط کانال را سنجیده) | گزارش: کدام مسیر پیام گروه را می‌دهد، با چه تأخیری |
| ۵-۲ | سرویس واسط شبک ⇒ هر گروه مشتری یک Conversation با پیوند Customer/Project | پیام گروه در چت smart-org؛ پاسخ از چت به همان گروه برمی‌گردد |
| ۵-۳ | Helpdesk برای کارهای مشتری + پیوند به Project | تیکت مشتری و Task ی فنی یکی می‌شوند |
| ۵-۴ | دستیار گروه (ربات اعلام‌شده) با دادهٔ Project/Task؛ داده‌ی محرمانه فقط Ollama ی office | پاسخ درست به سه پرسش نمونهٔ وضعیت پروژه |

## فاز ۶ — BI، SSO، محتوا (بعد از ۱۰/۱۷)

**تصمیم‌های ۱۴۰۵/۰۹/۰۶:** اپ ERP `smart_org` (نه atlas_ai) · SSO = **Keycloak** · نگهداری چت **۱۲ ماه داغ** سپس پارتیشن فشردهٔ خواندنی، بدون حذف.
Insights + پنل Metronic (درخت تسک، صرف روزانه/هفتگی به تفکیک مدل، زمان انتظار مشتری، milestone) ·
SSO (پرسش ۲۶) · شبک/WordPress · کوچک‌کردن `CLAUDE.md` و جور کردن GapCode/Ollama.

## پرسش‌های باز (۲۶–۲۹ سند معماری) — پیشنهاد آماده
۱. **SSO:** Keycloak (پیشنهاد) یا خود smart-org ارائه‌دهندهٔ OIDC؟ Keycloak یعنی یک سرویس و RAM بیشتر.
۲. **انتشار محتوا:** فیلد `atlas_publishable` روی Task، تأیید مدیر بازاریابی (پیشنهاد)؟
۳. **نگهداری چت مشتری:** ۱۲ ماه داغ، بعد پارتیشن فشردهٔ خواندنی، بدون حذف (پیشنهاد)؟
۴. **شروع:** فاز ۰ همین هفته (پیشنهاد)؟ کارت ۰-۱ دست CORE است و بقیهٔ فاز ۰ به آن بند است.
