# مدیریت تسک — نگاشت به ERPNext و مسیر مرحله‌ای

> ۱۴۰۵/۰۸/۲۱ — دستور سعید (از راه PMO-M40): از این پس تسک‌های پروژه‌های پلتفرم اطلس
> در بخش «پروژه‌ها»ی سازمان هوشمند تعریف می‌شوند؛ پشت آن ERPNext (Project/Task/
> Timesheet، کلید API به‌ازای هر کاربر، Custom Field های `atlas_target_value`،
> `atlas_expected_output`، `atlas_session_code`، `atlas_unit`؛ شرح غنی در
> `Task.description` با Text Editor). این سند نقشه‌ی منابع فعلی، مدل هدف و پیشنهاد
> مرحله‌ای است. مرجع فاز: [`PLAN-PHASE2.md`](../../smart-org/tasks/project-management/PLAN-PHASE2.md)
> (کارت‌های ۱۸–۱۹)، فاز ۱: [`PLAN.md`](../../smart-org/tasks/project-management/PLAN.md).

## ۱. هدف

امروز «تسک» در شش جای مستقل نگه داشته می‌شود (دفتر نوبت، task packها، HANDOFF،
ROADMAP، کارتابل PMO، سند عملیات) و هیچ‌کدام منبع واحد نیست. تصمیم سعید یک منبع
حقیقت می‌خواهد که هم مدیرهای Claude و هم آدم (سعید، کارمندها) بتوانند در یک پنل
ببینند، فیلتر کنند و زمان ثبت کنند — بدون این‌که ابزارهای فعلی (`ledger.sh`،
کارت‌ها، HANDOFF) از کار بیفتد. این سند آنچه هست را می‌شمارد، نگاشت به ERPNext را
مشخص می‌کند و مرحله‌بندی پیاده‌سازی را پیشنهاد می‌دهد.

## ۲. نقشه‌ی منابع فعلی

| منبع | چه نگه می‌دارد | چه کسی می‌نویسد | حجم | ERPNext چه چیزش را می‌گیرد |
|---|---|---|---|---|
| [`ledger.sh`](../../../scripts/ops/ledger.sh) + `sessions.jsonl` | ردیف به‌ازای هر نوبت مدیر: `code, app, title, status, claimed_at/closed_at, commits[], cost_usd, ctx_pct, model, cards[], modules[], note, result` | هر مدیر، با `claim`/`add-session`/`close` | ۶۷۳ ردیف، فایل append-only JSONL | ردیف باز ⇒ Task باز با `atlas_session_code`؛ هر ردیف بسته ⇒ Timesheet یا Comment روی همان Task؛ فایل خودش برای ممیزی append-only می‌ماند، منبع حقیقت نمی‌ماند |
| [`modules.jsonl`](../../../scripts/ops/ledger.sh) (دفتر پختگی) | لایه‌ی هر (app, module) و وضعیت هسته (`local/candidate/in-core`) | `ledger.sh add` در پایان کارتی که لایه عوض شده | — (جدا از sessions) | خارج از دامنه‌ی این سند؛ پختگی ماژول نه تسک است، می‌ماند |
| `docs/*/tasks/<phase>/PACK.md` + `cards/NN.md` | سربرگ فاز + جدول مالکیت/وضعیت؛ هر کارت یک فایل: `agent/paths/commit/copy/spec/must/test/pass` | مدیر فاز (کارت را می‌نویسد، کارگر اجرا می‌کند) | ۴۵۴ فایل کارت در کل مخزن (bazaar ۱۶۷، smart-org ۱۶۱، barbari-demo ۳۱، etebar ۲۲، core ۲۱، aatilis-panel ۱۷، kalapix ۱۷، shaback ۱۵، vakil-yar ۲) | کارت ⇒ Task (یک پروژه به ازای هر فاز یا یک Project مشترک با milestone)؛ متن کارت ⇒ `Task.description`؛ جدول مالکیت PACK ⇒ وضعیت Task در ERP |
| `docs/*/tasks/<phase>/HANDOFF.md` | روایت نوبت برای جانشین: وضعیت فاز، جدول کارت‌ها، تصمیم‌های قطعی‌شده، سؤال باز، تله‌ها | مدیری که به سقف context می‌رسد (`/impl-handoff`) | ۲۱ فایل | نمی‌رود به ERP — یادداشت فنی برای Claude باقی می‌ماند؛ فقط لینک به Task (یا کد نوبت) در آن اضافه می‌شود |
| `docs/*/ROADMAP.md` | فهرست کارهای باز بدون مهلت یا با افق بلند، به‌ازای هر اپ | مدیر اپ | ۱۲ فایل، ۳۳ تا ۷۷۳ خط (کلاپیکس بزرگ‌ترین) | ردیف‌های باز ⇒ Task بی‌مهلت یا Milestone در Project همان اپ؛ فایل بعد از import یا خلاصه می‌شود یا فقط لینک به ERP می‌دهد |
| [`IMPLEMENTATION_MANAGEMENT.md`](./IMPLEMENTATION_MANAGEMENT.md) | پروتکل مدیر/کارگر، قالب کارت، بودجه‌ی context، بازبینی | دستی، سعید/مدیرها | ۱٬۰۴۲ خط؛ بخش کارت‌ها: §۴ (قالب PACK/کارت)، §۲ (چرخه‌ی کار) | روش می‌ماند در گیت؛ فقط اشاره‌ی «کارت = Task در ERP» به آن اضافه می‌شود، بازنویسی کامل لازم نیست |
| [`MANAGER_CARD.md`](./MANAGER_CARD.md) | کارت شروع مدیر (۳۵ خط) — چک‌لیست اول نوبت | دستی | کوتاه | بدون تغییر؛ یک خط «اگر فاز Task ی ERP دارد، `--task` بده» اضافه می‌شود |
| [`MATURITY_LEDGER.md`](./MATURITY_LEDGER.md) | چرا دفتر پختگی append-only است، دفتر نشست‌ها §۵ | دستی | ۱۶۶ خط | بدون تغییر؛ منطق append-only را این سند برای تسک هم به کار می‌برد |
| [`SESSION_OVERSIGHT.md`](./SESSION_OVERSIGHT.md) | نظارت زنده روی نوبت کارشناس فنی | دستی | ۲۷۱ خط | خارج از دامنه؛ نظارت نوبت است نه تسک |
| [`TOKEN_ECONOMY.md`](./TOKEN_ECONOMY.md) | هزینه‌ی هر ابزار، قاعده‌ی صرفه، تفکیک مدل | دستی، با عدد اندازه‌گیری‌شده | ۴۴۵ خط | بدون تغییر؛ هزینه‌ی فراخوانی ERPNext API باید به همین روش بعداً سنجیده شود |
| کارتابل PMO (`aatilis_ops/سازمان/.../کارتابل.md`) | کار بین‌مدیری/سازمانی، نه کارت فاز: «کار باز»، «منتظر سعید»، «تصمیم‌ها»، «پرسش‌های باز» | PMO | ۳۲۷ خط، ردیف شماره‌دار | **موازی می‌ماند** تا تصمیم سعید (پرسش ۲ ی PLAN-PHASE2 §پرسش باز)؛ دامنه‌اش بین‌سازمانی است نه تسک یک اپ، نگاشت مستقیم به Project/Task ندارد |
| `docs/smart-org/AGENT_ORG.md` | چرخه‌ی نوبت مدیر agent (نه تسک کاری) | دستی | — | خارج از دامنه؛ درباره‌ی نوبت Claude است نه تسک محصول |
| `.claude/commands/impl-handoff.md` / `impl-manager-chip.md` / `impl-retro.md` | قاعده‌ی تولید HANDOFF، ساخت نوبت جانشین، بازخورد پایان فاز | دستی (slash command) | ۹۶ / ۱۲۰ / ۱۱۸ خط | روش تولید HANDOFF یک خط می‌گیرد: «اگر فاز Task ی ERP دارد، لینکش را در سرتیتر HANDOFF بگذار» |

## ۳. مدل هدف — ERPNext منبع حقیقت تسک

| مفهوم فعلی | معادل ERPNext | فیلد/نگاشت |
|---|---|---|
| اپ (bazaar، etebar، …) | **Project** | Custom Field `atlas_app` = کد اپ از `apps.tsv` (یک Project به ازای هر اپ، یا به‌ازای هر فاز اگر طول عمر فاز بلند باشد — تصمیم کارت ۱۸) |
| کارت (`cards/NN.md`) | **Task** | شرح کامل کارت (agent/paths/copy/spec/must/test/pass) در `Task.description` (Text Editor)؛ شماره‌ی کارت در عنوان Task |
| کد نوبت مدیر (`ledger.sh claim`) | Custom Field **`atlas_session_code`** روی Task | یک نوبت می‌تواند چند Task را claim کند؛ فیلد چندمقداری یا Comment به‌ازای هر claim — جزئیات در کارت ۱۹ |
| ردیف `sessions.jsonl` | **Timesheet** یا **Comment** روی Task | باز (`claim`) ⇒ Comment «claimed by <code>»؛ بسته (`add-session`) ⇒ Timesheet با مدت و `cost_usd`/`ctx_pct` در شرح |
| HANDOFF.md | یادداشت فنی در گیت، **لینک‌شده** از Task | `Task.description` یک خط «HANDOFF: <مسیر گیت>» می‌گیرد؛ خودِ فایل در گیت می‌ماند (قاعده‌ی §۴) |
| ROADMAP.md | Task های باز بی‌مهلت، یا **Milestone** | ردیف‌های بی‌تاریخ ⇒ Task بی `exp_end_date`؛ ردیف‌هایی که افق مشترک دارند ⇒ Milestone در همان Project |
| هدف/خروجی مورد انتظار کارت | Custom Field های `atlas_target_value`، `atlas_expected_output`, `atlas_unit` | برای کارت‌هایی که عدد/خروجی قابل‌سنجش دارند (مثلاً «۱۰ تسک import شود») |

## ۴. چه می‌ماند در گیت، چه می‌رود به ERP

| می‌ماند در گیت | می‌رود/می‌آید از ERP |
|---|---|
| کد (apps/**، packages/**) | — |
| `PACK.md` به‌عنوان **سربرگ فنی فاز** (مرجع copy/spec/agent انتخابی) — ERP شرح کسب‌وکاری را می‌گیرد، نه جزئیات فنی مسیر/agent | تعریف و وضعیت تسک (باز/بسته/مسدود) — ERP منبع حقیقت، PACK فقط لینک می‌دهد |
| HANDOFF به‌عنوان یادداشت فنی برای جانشین Claude (تصمیم، تله، سؤال باز) | ساعت کار و هزینه (Timesheet) |
| `IMPLEMENTATION_MANAGEMENT.md`، `TOKEN_ECONOMY.md`، قالب کارت و پروتکل مدیر/کارگر | فهرست پروژه‌ها/تسک‌های باز برای دید سعید و کارمندها در پنل |
| `ledger.sh` به‌عنوان ابزار CLI (حالا با پل به ERP، نه جایگزین آن) | ROADMAP بلندمدت (Milestone) |
| کارتابل PMO (موازی تا تصمیم سعید) | — |

## ۵. پیشنهاد پیاده‌سازی مرحله‌ای

| مرحله | کار | مهلت پیشنهادی | معیار پذیرش |
|---|---|---|---|
| ۱ | Custom Field `atlas_app` روی Project؛ اسکریپت استخراج مکانیکی کارت‌های باز از ROADMAP/TASKS/task pack با Ollama (`ask.py --task extract-json`) ⇒ `atlas-tasks.json`؛ **بازبینی انسانی/Claude قبل از import** (شماره‌ها و تصمیم‌ها را Ollama نسنجیده قبول نکند) | کارت ۱۸ (فاز ۲ موجود) | روی dev: هر اپ یک Project؛ اجرای دوم import ⇒ ۰ تغییر (idempotent) |
| ۲ | `ledger.sh claim --task <ERP-task-id>` — claim هم‌زمان کد نوبت را در ledger و Comment را در Task ERP می‌گذارد | بعد از ۱ | `claim --task` روی dev یک Comment با کد نوبت می‌نشاند؛ بدون `--task` رفتار فعلی دست‌نخورده |
| ۳ | `ledger.sh add-session` در کنار نوشتن ردیف jsonl، اگر Task لینک‌شده دارد یک Timesheet با مدت/هزینه می‌سازد | ✅ پیاده شد، کارت ۲۱ | بستن نوبتی با `--task` ⇒ یک Timesheet تازه در ERP با `cost_usd`/مدت درست |
| ۴ | قالب HANDOFF یک خط می‌گیرد: «ERP task: <لینک>»؛ `impl-handoff` آن را از جدول مالکیت PACK می‌خواند | ✅ Card 22 | HANDOFF تازه‌ای که از فازی با Task ی ERP نوشته می‌شود، آن لینک را دارد |
| ۵ | کارتابل PMO **موازی** می‌ماند تا سعید صریح بگوید حذف شود (دامنه‌اش بین‌سازمانی است، نه تسک یک اپ) | تصمیم جدا از سعید | — |
| ۶ | سنجش هزینه‌ی واقعی فراخوانی ERPNext API از داخل نوبت مدیر (طبق روش `TOKEN_ECONOMY.md`) و افزودن نتیجه به همان سند | ✅ SMO-M65 — [`TOKEN_ECONOMY.md` §۸-ب](./TOKEN_ECONOMY.md) | `task-find` ~۵۵–۶۰ توکن به‌ازای هر تسک؛ `claim --task`/`add-session` ~۰ |

## ۶. ریسک‌ها

| ریسک | اثر | کاهش |
|---|---|---|
| استخراج Ollama از ROADMAP/کارت‌ها عدد یا تصمیم را اشتباه بخواند | Task غلط در ERP، گمراه‌کردن نوبت بعدی | بازبینی انسانی/Claude قبل از `import-atlas-tasks.mjs`؛ `--dry-run` همیشه اول |
| دو منبع حقیقت موقت (ledger جاری + ERP) هم‌زمان زنده بمانند | ناهم‌خوانی وضعیت، claim دوباره‌ی همان کار | مرحله‌بندی با idempotent import؛ `claim --task` کد نوبت را در هر دو جا هم‌زمان می‌نویسد |
| کلید API به‌ازای هر کاربر گم شود یا به اشتباه مشترک شود | دسترسی نادرست، تسک به نام کاربر غلط ثبت شود | provisioning از همان مسیر `provision-user.ts` ی موجود (کارت‌های فاز ۱)، نه دستی |
| PACK/کارت گیت و Task ERP واگرا شوند (یکی ادیت شود دیگری نه) | سردرگمی مدیر بعدی درباره‌ی منبع حقیقت | قاعده‌ی روشن §۴: ERP وضعیت، PACK فقط لینک و جزئیات فنی مسیر |
| حجم import (۴۵۴ کارت + ۱۲ ROADMAP) بار اول سنگین شود و رصد نشود | نوبت import به سقف context بخورد یا نیمه‌کاره بماند | اجرا موج به موج (یک اپ در هر نوبت)، گزارش ≤۵ سطری به PMO بعد از هر موج (طبق PLAN-PHASE2) |

## ۷. پرسش‌های باز برای سعید

۱. واحد Project در ERP یکی به‌ازای هر **اپ** باشد یا یکی به‌ازای هر **فاز** (مثل `docs/*/tasks/<phase>`)؟ پیشنهاد: یک Project به‌ازای هر اپ، فاز به‌صورت Milestone — فازها می‌آیند و می‌روند ولی اپ ثابت است.

۲. کارتابل PMO بعد از پایان مرحله‌ی ۴ (کارت ۱۸–۱۹) حذف شود یا موازی بماند؟ پیشنهاد: موازی تا دیده شود پنل ERP برای کار بین‌سازمانی (نه فقط تسک یک اپ) کافی است یا نه.

۳. دسترسی کلید API برای مدیرهای Claude (نه فقط کارمند انسانی) چطور provision شود — یک کاربر سرویس مشترک یا کلید جدا به‌ازای هر session code؟ پیشنهاد: کاربر سرویس مشترک «atlas-manager» با رصد از طریق Comment که کد نوبت را می‌نویسد، تا شمار کلیدها منفجر نشود.

۴. ROADMAP های بلند (کلاپیکس ۷۷۳ خط) به‌طور کامل import شوند یا فقط ردیف‌های فعال/باز؟ پیشنهاد: فقط ردیف‌های بدون علامت ✅/بسته، چون بقیه تاریخی‌اند و در گیت سالم می‌مانند.
