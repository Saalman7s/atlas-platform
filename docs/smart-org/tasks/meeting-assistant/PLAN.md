# برنامه — دستیار جلسات و کلاس (ماژول سوم سازمان هوشمند)

> **SMO-M46** (برنامه) · **SMO-M49** (بازنگری و اجرا) · ۱۴۰۵/۰۸/۲۰ · دستور سعید (از راه PMO-M37): «یک دستیار جلسات هم داشتیم؛ بعد از پروژه‌ها
> به‌عنوان **سومین ماژول** سازمان هوشمند بیاورش بالا».
> **بازنگری ۱۴۰۵/۰۸/۲۰ (جواب سعید به §۸):** هر ۴ پرسش «بله»، با سه تغییر:
> ۱) **منشی زنده در فاز ۱ هست** — پردازش هم‌زمان حین جلسه، روی **سرور دفتر**، «هر ~۱۰ ثانیه پردازش شود، متن برایم تایپ شود و سؤال‌های پیشنهادی بیاید»
>    («دستیار روی لپ‌تاپ خوب جواب داده»)؛ پاس `fa-large` پس از جلسه برای صورتجلسه همچنان هست.
> ۲) **حالت کلاس:** همین دستیار برای کلاس درس، هم وقتی آموزش می‌دهد و هم وقتی آموزش می‌گیرد.
> ۳) **دیکته‌ی پنل:** «همین صوت پنل که به متن تبدیل می‌کند جالب است» ⇒ یک قابلیت مشترک در core روی همان سرویس رونویس، نه کپی.
> مرجع‌ها: `docs/smart-org/BRIEF.md` (ردیف «ربات گروه‌ها + دستیار جلسات»، §۶)، `tasks/project-management/{PLAN,HANDOFF}.md` (ماژول دوم)،
> `aatilis_ops/tools/transcribe/{README.md,live.py,jalase.sh}` (درس‌های دو اجرای اول)، `services/transcriber/README.md`،
> `docs/smart-org/features/voice/HANDOFF_TO_OFFICE_SERVER.md` (رونویس پنل، کارت ۱۹–۲۰ ی چت)، `tasks/chat/ROUTE2_BRIEF.md`.

## ۰. آنچه از قبل داریم (بازبینی شد؛ از صفر ساخته نمی‌شود)

| تکه | کجا | وضعیت | در این ماژول |
|---|---|---|---|
| رونویسی فارسی محلی (faster-whisper، `fa-turbo` / `fa-large`) | `aatilis_ops/tools/transcribe/transcribe.py` (کپی استقراری `/opt/transcriber/tool`) | ✅ اندازه‌گیری‌شده | **موتور** — بی تغییر؛ `load_model`/`normalize_fa`/`clock` از آن import می‌شود |
| منشی زنده‌ی لپ‌تاپ (`jalase.sh` + `live.py`: پنجره‌ی ۱۰s + هم‌پوشانی ۲s، مدل مقیم) | `aatilis_ops/tools/transcribe/` | ⚠ به گفته‌ی سعید «خوب جواب داده»، ولی دو اجرای ثبت‌شده شکست داشت (پایین) | **الگوی حلقه** همین است؛ به سرور دفتر و پنل منتقل می‌شود با رفع سه عیب |
| سرویس رونویس پنل | `services/transcriber` (Node، loopback `127.0.0.1:4036`)؛ استقرار: `/opt/transcriber/{app,tool,models,site}` با یونیت `smart-org-transcriber.service` (کاربر `svc-transcriber`، `ProtectHome`) | ✅ فقط کلیپ کوتاه (۸MiB/۹۰s)، یک spawn برای هر درخواست، نگهبان رم `min(CT,host)` | **گسترش** با «نشست زنده» (کارت ۱) و «کار بلند» (کارت ۶) |
| دکمه‌ی میکروفون چت و کلاینت رونویس | `apps/smart-org/app/dashboard/chat/components/voice-input.tsx`، `lib/voice/{transcriber-client,sniff,errors,archive,config,in-flight}.ts`، `app/api/chat/transcribe/route.ts` | ✅ زنده روی 3019 | **به core منتقل** می‌شود (`@atlas/voice`، کارت ۳) |
| مسیر LLM: ایستگاه‌های Claude (سقف مصرف SMO-M38) و Ollama (`qwen3:8b`) | `apps/smart-org/lib/ai/{hub-client,stations,ollama-models}.ts` | ✅ | سؤال پیشنهادی زنده + خلاصه و استخراج |
| نوع سند «صورتجلسه» (`MINUTES`) | `packages/core/database/prisma/smart-org/schema.prisma` | ✅ | صورتجلسه = یک `Document` |
| Task ی ERPNext با سه فیلد الزامی | ماژول دوم | ⏳ | تسک‌های جلسه (کارت ۹) |
| ربات بله/ایتا | `~/projects/shaback` | ✅ جدا | فقط فاز ۲ |

**سه عیب منشی لپ‌تاپ که این‌جا رفع می‌شود:** ۱) تونل لپ‌تاپ↔dev تک‌نقطه‌ی شکست بود ⇒ ضبط در مرورگر، پردازش روی سرور دفتر، بی ssh؛
۲) `live.py` وقتی عقب می‌افتاد **کل صوت عقب‌مانده را یک‌جا** رمزگشایی می‌کرد (`raw = f.read((avail - start_frame) * frame)`) ⇒ پنجره بزرگ‌تر، کندتر، حلقه‌ی تکرار؛
این‌جا پنجره سقف دارد (≤ ۱۲s) و عقب‌افتادگی ⇒ پرش به تازه‌ترین صوت + علامت «جاافتاده» (پاس `fa-large` پرش می‌کند)؛ ۳) خروجی بیرون از مخزن/سیستم ⇒ همه در DB و MinIO.

## ۱. هدف و کاربر

| قلم | تصمیم | وضعیت |
|---|---|---|
| مسئله | جلسه‌ها نه صورتجلسه‌ی قابل اتکا دارند نه تسک؛ در کلاس هم نکته و سؤال از دست می‌رود | واقعیت |
| حین جلسه/کلاس (زنده) | هر ~۱۰ ثانیه متن تازه روی صفحه «تایپ» می‌شود؛ هر ~۳۰ ثانیه (یا هر ۲۰۰ کلمه‌ی تازه) **سؤال‌های پیشنهادی** و نکته‌ها تازه می‌شوند | ✅ سعید ۰۸/۲۰ |
| پس از جلسه | پاس `fa-large` روی صوت کامل ⇒ متن قابل اتکا ⇒ خلاصه، مصوبه‌ها، تسک‌ها (عدد + مهلت + مسئول + خروجی) با `[mm:ss]` ⇒ تأیید دبیر ⇒ صورتجلسه + Task ERPNext + اعلان | ✅ |
| حالت‌ها | `MEETING` (جلسه) · `CLASS_TEACH` (من درس می‌دهم) · `CLASS_LEARN` (من درس می‌گیرم) — §۲.۳ | ✅ سعید ۰۸/۲۰ |
| دیکته‌ی پنل | دکمه‌ی میکروفون مشترک برای هر ورودی متنی پنل (چت، شرح تسک، یادداشت جلسه) — §۲.۴ | ✅ سعید ۰۸/۲۰ |
| انسان در حلقه | هیچ تسکی خودکار به ERPNext نمی‌رود؛ متن زنده خام است و مبنای مصوبه نیست | تصمیم |
| کاربر فاز ۱ | خود آتیلیس؛ مشتری‌ها بعداً tenant | ✅ |
| منبع صدا | میکروفون (حضوری) · **صدای تب مرورگر** (`getDisplayMedia` با audio، برای جلسه/کلاس آنلاین؛ فقط دسکتاپ Chrome/Edge) · بارگذاری فایل (فقط پس از جلسه) | پیشنهاد (پرسش ۴ ی §۸) |

## ۲. معماری

| لایه | تصمیم | دلیل |
|---|---|---|
| جای کد | بخش اپ `apps/smart-org`: `app/dashboard/meetings/**`، `app/api/meetings/**`، `lib/meetings/**`، یک ردیف منو. قابلیت صوت مشترک ⇒ `packages/core/voice` (`@atlas/voice`). اپ تازه نه | AGENTS.md |
| ضبط | مرورگر، **دو جریان از یک میکروفون**: (الف) `AudioWorklet` ⇒ PCM16 مونو ۱۶kHz، هر ۱۰s یک تکه (~۳۲۰KB) ⇒ API زنده؛ (ب) `MediaRecorder` Opus قطعه‌های ۶۰s ⇒ presigned PUT به MinIO (`smart-org-meetings/<id>/part-NNNN.webm`) برای آرشیو و پاس `fa-large`. قطع شبکه ⇒ (ب) در IndexedDB صف، (الف) دور ریخته می‌شود و پاس دوم پرش می‌کند | تکه‌های `MediaRecorder` جز اولی هدر ندارند و مستقل رمزگشایی نمی‌شوند ⇒ برای زنده PCM خام |
| رونویسی زنده | `services/transcriber` **نشست زنده**: یک فرزند پایتون مقیم (`worker/live_worker.py`، JSON-lines روی stdin/stdout، import از `transcribe.py`) که مدل را **یک بار** برای کل نشست بار می‌کند؛ `POST /live` ⇒ `{sessionId}` · `POST /live/:id/chunk?seq=N` (بدنه PCM) ⇒ `{segments, lagMs}` · `DELETE /live/:id`. پنجره = تکه‌ی تازه + ۲s هم‌پوشانی، **سقف ۱۲s**؛ متن با جابه‌جایی زمان و حذف هم‌پوشانی (`emitted_to` ی `live.py`)؛ فیلتر تکرار (n-gram تکراری ≥۳ بار، `compression_ratio`>۲٫۴ ⇒ دور). **حداکثر یک نشست زنده** هم‌زمان (۴۰۹ برای دومی)؛ بی تکه به مدت ۶۰s ⇒ نشست بسته و رم آزاد. نگهبان رم پیش از بار کردن مدل، نه هر تکه | یک spawn برای هر تکه یعنی بار کردن ۱٫۹G هر ۱۰ ثانیه — غیرممکن |
| مدل زنده | پیش‌فرض `fa-turbo` (روی CPU لپ‌تاپ ۱٫۸× بی‌درنگ ⇒ ۱۰s در ~۵٫۵s)؛ اگر سنجش کارت ۱ روی ۱۰ هسته‌ی 103 نشان داد `fa-large` تکه‌ی ۱۰s را در ≤ ۷s رمزگشایی می‌کند، `fa-large` (روی صوت شلوغ بهتر) | README transcribe: «صوت شلوغ جای fa-large است» |
| سؤال پیشنهادی زنده | `lib/meetings/live-assist.ts` از `hub-client`: ورودی = ۳ دقیقه‌ی آخر متن + خلاصه‌ی جاری (≤ ۱۵۰ کلمه) + حالت + دستور جلسه (اختیاری)؛ خروجی JSON (zod): `questions[≤3]`، `notes[≤3]`، `terms[≤3]` (فقط کلاس)، `summary`. ایستگاه Claude؛ `confidential` ⇒ Ollama. تکراری‌ها (شباهت متن) حذف | حدود ۱۲۰ فراخوانی در ساعت × ~۳k توکن |
| نمایش زنده | صفحه‌ی ضبط: ستون متن (تکه‌ها با `[mm:ss]` و جلوه‌ی تایپ)، کارت «بپرس» (سؤال‌ها، کلیک ⇒ «پرسیدم»/رد)، «نکته‌ها»، در کلاس «واژگان»؛ دکمه‌ی «یادداشت من» با دیکته (درس ۵: نوشتن وسط جلسه عملی نیست ⇒ یک لمس). پیمایش خودکار، موبایل‌اول. تأخیر وضعیت (`lagMs`) نمایش داده می‌شود | خواست سعید |
| رونویسی پس از جلسه | همان سرویس، `POST /jobs {bucket,prefix}` ⇒ `202`؛ صف تک‌کاره، `fa-large`، `nice`/`ionice`، انتظار به‌جای خطا وقتی رم کم است؛ خروجی `transcript.json/.md/.srt`. فقط وقتی نشست زنده‌ای باز نیست اجرا می‌شود | درس ۴: مبنای صورتجلسه پاس دوم `fa-large` است |
| خلاصه و استخراج | `lib/meetings/extract.ts` (hub-client، zod)؛ ضد خیال‌بافی: هر ردیف `quote`+`quoteTs`، `quote` نایافته در متن ⇒ حذف؛ اسم ⇒ Membership | — |
| تسک‌ها ⇒ ERPNext · صورتجلسه · اعلان | مثل قبل: پس از تأیید، `Task` با `atlas_meeting_id` از `lib/pm/**`، `Document` ی `MINUTES`، `Notification`. فقط حالت `MEETING` (کلاس: «تکلیف» فاز ۲) | ✅ پرسش ۳ |
| UI | Metronic upstream: فهرست ← `crm/notes/{notes-list,page-header}.tsx`؛ Sheet تازه ← `crm/notes/new-notes-sheet.tsx`؛ جدول تسک ← `crm/tasks/task-list.tsx`؛ خط زمانی متن ← `crm/company/company-records-activity.tsx`؛ ستون «بپرس»/نکته‌ها ← `crm/company/*` کارت‌های کناری؛ تاریخ `@atlas/persian-date` | `AGENT_TEMPLATE.md` |

### ۲.۱ مدل داده (Prisma smart-org، migration `db:migrate:smart-org meetings`)

| جدول | ستون‌ها |
|---|---|
| `Meeting` | `id`, `workspaceId`, `kind` (`MEETING`·`CLASS_TEACH`·`CLASS_LEARN`)، `title`, `agenda?` (متن؛ برای کلاس «سرفصل»)، `audioSource` (`MIC`·`TAB`·`UPLOAD`)، `startsAt`, `endedAt?`, `createdByMembershipId`, `secretaryMembershipId`, `erpProject?`, `confidential`, `consentAt`, `status` (`LIVE`·`UPLOADED`·`TRANSCRIBING`·`EXTRACTING`·`REVIEW`·`APPROVED`·`FAILED`)، `audioPrefix`, `partCount`, `durationSec?`, `transcriptKey?`, `summary?`, `minutesDocumentId?`, `llmRoute?`, `audioDeletedAt?` |
| `MeetingAttendee` | `meetingId`, `membershipId?`, `externalName?` |
| `MeetingLiveSegment` | `id`, `meetingId`, `seq` (شماره‌ی تکه)، `startMs`, `endMs`, `text`, `gap` (bool، تکه‌ی جاافتاده)؛ یکتا `(meetingId, seq, startMs)` |
| `MeetingSuggestion` | `id`, `meetingId`, `kind` (`QUESTION`·`NOTE`·`TERM`·`MY_NOTE`)، `text`, `detail?` (معنی واژه)، `atMs`, `state` (`SHOWN`·`USED`·`DISMISSED`)، `createdAt` |
| `MeetingItem` | `id`, `meetingId`, `kind` (`DECISION`·`TASK`·`QUESTION`)، `text`, `quote`, `quoteTs`, `assigneeMembershipId?`, `targetValue?`, `unit?`, `dueDate?`, `expectedOutput?`, `state` (`PROPOSED`·`EDITED`·`REJECTED`·`APPROVED`·`PUSHED`)، `erpTaskName?` |

### ۲.۲ حلقه‌ی زنده — یک تکه از آغاز تا نمایش

```
مرورگر (AudioWorklet، ۱۰s PCM)
  └─ POST /api/meetings/:id/live/chunk?seq=N   (Next، احراز + حاضر بودن + status=LIVE)
       └─ POST 127.0.0.1:4036/live/:sid/chunk  (bearer، مدل مقیم)  ⇒ segments
       └─ ذخیره‌ی MeetingLiveSegment ⇒ پاسخ {segments, lagMs}
       └─ هر ۳ تکه: live-assist (بی‌انتظار، پس‌زمینه) ⇒ MeetingSuggestion
  └─ GET /api/meetings/:id/live/suggestions?after=<ts>   (هر ۱۰s همراه تکه‌ی بعد)
```
- تکه‌ها ترتیبی‌اند (`seq`)؛ تکه‌ی تکراری ⇒ idempotent؛ تکه‌ی گم‌شده ⇒ `gap`.
- اگر `lagMs` > ۲۰s (سرور عقب است) API تکه‌ی میانی را رد می‌کند (`skipped`) تا تأخیر رشد نکند — عیب ۲ ی `live.py`.
- نشست سرویس رونویس با پایان جلسه یا ۶۰s بی تکه بسته می‌شود؛ باز کردن دوباره همان جلسه ⇒ نشست تازه، `seq` ادامه.

### ۲.۳ حالت کلاس

| | `CLASS_TEACH` (درس می‌دهم) | `CLASS_LEARN` (درس می‌گیرم) |
|---|---|---|
| زنده — «بپرس» | سؤال برای سنجش فهم دانشجو؛ «این مفهوم را هنوز توضیح ندادی» در برابر سرفصل | سؤال برای پرسیدن از استاد (ابهام، مثال، کاربرد) |
| زنده — نکته‌ها / واژگان | نکته‌ی جاافتاده نسبت به سرفصل | نکته‌برداری خودکار؛ **واژگان** (اصطلاح + معنی کوتاه) |
| پس از کلاس | خلاصه‌ی درس، پرسش‌های دانشجوها، پیشنهاد جلسه‌ی بعد | جزوه (خلاصه + نکته‌ها + واژگان + سؤال‌های بی‌پاسخ)، خروجی Markdown/PDF؛ بی Task ی ERPNext |
| حریم | همان قاعده‌ی رضایت؛ کلاس آنلاین با صدای تب | همان |

پیاده‌سازی: یک فایل پرامپت برای هر حالت در `lib/meetings/prompts/{meeting,class-teach,class-learn}.ts`؛ همه‌ی کد دیگر مشترک است.

### ۲.۴ دیکته‌ی پنل — پیشنهاد (core، نه کپی)

| لایه | پیشنهاد |
|---|---|
| بسته | `packages/core/voice` ⇒ `@atlas/voice` با دو ورودی: `@atlas/voice/server` (کلاینت سرویس رونویس، `sniff`، خطاهای فارسی، `in-flight`؛ تزریق env از اپ) و `@atlas/voice/client` (`useMicRecorder` با حالت کلیپ و حالت جریانی PCM، `<DictationButton onText>` روی `Button` ی `@atlas/ui`، رشته‌های فارسی پیش‌فرض قابل جایگزینی) |
| اپ | smart-org فقط مسیر API (`/api/voice/transcribe`، احراز + سهمیه + آرشیو) و به‌کاربردن دکمه را دارد؛ `/api/chat/transcribe` نام مستعار همان می‌ماند تا چت نشکند |
| ورودی‌ها در فاز ۱ | چت (موجود، منتقل)، شرح/یادداشت تسک ماژول دوم، «یادداشت من» در جلسه. باقی ورودی‌ها با یک خط `<DictationButton>` |
| رفتار | فاز ۱: «بزن، حرف بزن، دوباره بزن ⇒ متن به انتهای فیلد افزوده شود» (کلیپ ≤ ۹۰s، `fa-turbo`). فاز ۱ب: دیکته‌ی جریانی روی همان نشست زنده‌ی کارت ۱ (تکه‌ی ۳s) پس از سنجش بار سرور |
| اپ‌های دیگر | هر اپ دیگر (etebar، vakil-yar…) با همان بسته و یک route همان کار را می‌کند؛ سرویس رونویس یکی است |

## ۳. میزبانی و منابع (LXC 103)

| قلم | عدد/تصمیم |
|---|---|
| رم LXC 103 | ۲۲G (سقف میزبان ۲۰G)؛ `MemAvailable` دیده‌شده ۱٫۲–۷٫۵G (۰۸/۲۰ ساعت کار: ۷٫۱G؛ دو `next-server` ≈ ۳٫۲G و ۱٫۸G) |
| نشست زنده | یک مدل مقیم: `fa-turbo` ≈ ۱٫۹G (کارت ۱۹)، `fa-large` سنجیده نشده (کارت ۱ می‌سنجد). حداکثر **یک** نشست زنده؛ نگهبان: بار کردن فقط با `MemAvailable ≥ اوج سنجیده + ۷۰۰MB` |
| CPU | ۱۰ هسته؛ کارگر زنده `cpu_threads` = ۴ (کارت ۱ با ۴/۶/۸ می‌سنجد)، `nice 5` (زنده مهم‌تر از پاس دوم)؛ پاس دوم `nice 10`/`ionice -c3`، فقط وقتی نشست زنده باز نیست |
| شبکه | PCM ۱۶kHz مونو = ۳۲KB/s بالا (~۱۱۵MB/ساعت)؛ برای گوشی روی داده‌ی همراه سنگین است ⇒ فاز ۱ب: Opus در worklet اگر لازم شد |
| پاس دوم سنگین | ۱ ساعت `fa-large` روی CPU لپ‌تاپ ~۷۵ دقیقه؛ اگر 103 > ۲× زمان جلسه شد ⇒ لپ‌تاپ **می‌کشد** (از MinIO می‌گیرد، نتیجه را می‌گذارد) — dev به لپ‌تاپ وصل نمی‌شود |
| استقرار سرویس | کد در `services/transcriber`؛ نسخه‌ی زنده در `/opt/transcriber` (root، یونیت `smart-org-transcriber.service`، کاربر `svc-transcriber`) ⇒ **به‌روزرسانی `/opt` کار CORE است** (درخواست از راه PMO پس از کارت ۱). کارگرها روی پورت آزمایشی ۴۰۳۷ به‌عنوان saeed با `/opt/transcriber/{models,site}` می‌سنجند |
| LLM زنده | ~۱۲۰ فراخوانی/ساعت × ~۳k توکن ≈ ۳۶۰k توکن در هر ساعت جلسه، داخل سقف ایستگاه‌ها؛ Ollama بدیل |

## ۴. مراحل و کارت‌ها

> کارت‌های پنل فقط «پیاده‌سازی + tsc»؛ سعید روی 3019 می‌سنجد؛ تست مرورگر **یک بار** در پایان (کارت ۱۱).
> موج‌های الف و ب مستقل از ERPNext‌اند؛ کارت ۹ منتظر کارت‌های ۵ و ۷ ی ماژول دوم.

| # | کارت | مالک مسیر | کارگر | عدد | تست پذیرش |
|---|---|---|---|---|---|
| ۰ | ✅ دروازه‌ی سعید (§۸) | — | — | ۴ جواب | ۰۸/۲۰ |
| ✅ **۱** | **سرویس رونویس جریانی** (`be2de363`,`28d789fd`,`4dbd1b70`,`de25a347`; fa-large میانه ۵٫۰s/تکه، پیش‌فرض زنده): نشست زنده (`POST /live`، `POST /live/:id/chunk`، `DELETE /live/:id`، `GET /health` با وضع نشست)، کارگر پایتون مقیم `worker/live_worker.py`، پنجره‌ی سقف‌دار، فیلتر تکرار، بسته شدن بی‌کاری؛ **سنجش** روی 103: اوج RSS و زمان هر تکه‌ی ۱۰s برای `fa-turbo` و `fa-large` با ۴/۶/۸ رشته؛ README | `services/transcriber/**` | impl-build | ۳ endpoint | پورت ۴۰۳۷: صوت ≥ ۵ دقیقه به تکه‌های ۱۰s ⇒ متن پیوسته با زمان درست، بی جمله‌ی تکراری میان تکه‌ها؛ زمان پردازش هر تکه < ۱۰s (میانه) ثبت در README؛ نشست دوم ⇒ ۴۰۹؛ ۶۰s سکوت ⇒ فرزند مرده و رم آزاد؛ `__checks__/run.js` قدیمی سبز + چک تازه‌ی زنده با fake worker |
| ✅ **۲** | Prisma (`62e29f25`): `Meeting`(+`kind`، `audioSource`، `agenda`)، `MeetingAttendee`، `MeetingLiveSegment`، `MeetingSuggestion`، `MeetingItem` + enumها + migration | `packages/core/database/prisma/smart-org/**` | impl-build | ۵ جدول | `db:migrate:smart-org meetings` سبز؛ generate و tsc سبز |
| ✅ **۳** | `@atlas/voice` در core (`f94644a2`): انتقال `lib/voice/*` (بی `archive` که اپ‌محور است) و منطق `voice-input.tsx` به بسته؛ `useMicRecorder` (کلیپ + جریانی PCM ۱۶k با AudioWorklet، تکه‌ی قابل تنظیم) و `<DictationButton>`؛ چت smart-org روی بسته؛ route `/api/voice/transcribe` + نام مستعار قدیمی | `packages/core/voice/**`, `apps/smart-org/lib/voice/**`, `apps/smart-org/app/dashboard/chat/components/{voice-input,composer}.tsx`, `apps/smart-org/app/api/{voice,chat/transcribe}/**`, `apps/smart-org/package.json` | impl-build | ۱ بسته | tsc smart-org و بسته سبز؛ بسته `@/*` import نمی‌کند؛ رفتار چت بی تغییر (کد خوانده‌شده)؛ تابع down-sample در یک چک node با سینوسی ۴۸k ⇒ ۱۶k طول درست |
| ✅ **۴** | API جلسه و حلقه‌ی زنده (`a37e53db`,`4a9478d8`): ساخت جلسه (رضایت الزامی)، `live/start`، `live/chunk` (پراکسی به سرویس، ذخیره‌ی تکه، رد تکه‌ی عقب‌مانده)، `live/suggestions`، `live/stop`؛ `live-assist.ts` + سه پرامپت حالت؛ `access.ts` (حاضران + OWNER) | `apps/smart-org/app/api/meetings/**`, `apps/smart-org/lib/meetings/**` | impl-build | ۵ route | tsc سبز؛ چک `lib/meetings/__checks__/live.mjs` با سرویس جعلی: ۶ تکه ⇒ ۶ ردیف به ترتیب، تکه‌ی تکراری idempotent، بی رضایت ⇒ ۴۰۰، غیرحاضر ⇒ ۴۰۴، پس از ۳ تکه یک فراخوانی assist، `confidential` ⇒ مسیر Ollama |
| ✅ **۵** | UI زنده (`3c45cb71`): فهرست جلسه/کلاس، Sheet تازه (حالت، عنوان، سرفصل، حاضران، منبع صدا، محرمانه، تیک رضایت)، صفحه‌ی زنده (متن تایپ‌شونده، «بپرس»، نکته‌ها، واژگان، یادداشت با دیکته، تأخیر، پایان)، ردیف منو | `apps/smart-org/app/dashboard/meetings/**`, `apps/smart-org/config/menu.ts` | impl-metronic | ۲ صفحه + ۱ Sheet | tsc سبز؛ کپی از مراجع §۲ با drift مستند |
| ◐ ۶ | پاس دوم (سرویس 49575616، پنل 7778cb93؛ باقی ⇒ HANDOFF کارت ۶ج): `POST/GET /jobs` در سرویس (`fa-large`، صف تک‌کاره، انتظار رم، فقط بی نشست زنده) + آرشیو Opus ۶۰s در MinIO + بارگذاری فایل | `services/transcriber/**`, `apps/smart-org/app/api/meetings/[id]/{parts,finish,upload}/**` | impl-build | ۲ endpoint | صوت وارش ⇒ `transcript.json` با زمان پیوسته؛ کار دوم ⇒ `queued` |
| ✅ ۷ | استخراج پس از جلسه (f2386486, 261fca51, 0f00b1be) (خلاصه، مصوبه، تسک، پرسش؛ کلاس: جزوه/واژگان) + فیلتر ضد خیال‌بافی | `apps/smart-org/lib/meetings/{extract,pipeline}.ts`, `prompts/**` | impl-build | ۵ بخش | ۱۰۰٪ ردیف‌ها `quote` یافتنی؛ سعید ≥ ۷۰٪ تسک‌ها «درست» |
| ۸ | UI بازبینی: تب‌های خلاصه / مصوبه‌ها و تسک‌ها (جدول ویرایشی) / متن (پخش از همان ثانیه) / جزوه‌ی کلاس | `apps/smart-org/app/dashboard/meetings/[id]/**` | impl-metronic | ۴ تب | tsc سبز؛ ردیف ناقص ⇒ «پیش‌نویس» |
| ۹ | تأیید ⇒ Task ERPNext + `MINUTES` + اعلان، idempotent | `app/api/meetings/[id]/approve/**`, `lib/meetings/approve.ts`, `scripts/erpnext/desired.mjs` | impl-feature | ۳ اثر | تأیید دوم تسک تکراری نمی‌سازد |
| ۱۰ | نگه‌داری: صوت ۳۰ روز ⇒ حذف، متن می‌ماند؛ دیکته روی شرح تسک ماژول دوم | `scripts/ops/meetings-retention.py` + یونیت، ورودی‌های `app/dashboard/pm/**` (یک خط) | impl-feature | ۱ قاعده | جلسه‌ی عقب‌برده ⇒ صوت حذف، متن سالم |
| ۱۱ | تست مرورگر یک‌باره روی 3019 + `testing/flows/meetings.json` (پس از استقرار سرویس در `/opt` توسط CORE) | `docs/smart-org/testing/**` | impl-tester | ۱ جریان | جلسه ⇒ پخش صوت تستی در میکروفون مجازی ⇒ متن زنده ≤ ۲۰s تأخیر ⇒ سؤال پیشنهادی ⇒ پایان ⇒ پاس دوم ⇒ تأیید |
| ۱۲ | 🟢 دروازه‌ی سعید: prod | SMO + CORE | — | — | یک جلسه‌ی واقعی دفتر |
| ۱۳ | فاز ۲: گروه بله/ایتا، دیکته‌ی جریانی، تکلیف کلاس ⇒ Task، تشخیص گوینده | — | — | — | — |

موج‌ها: **الف** ۱ + ۲ + ۳ موازی · **ب** ۴ + ۵ (پس از الف) · **ج** ۶ + ۷ · **د** ۸ + ۱۰ · **ه** ۹ (پس از ماژول دوم) · **و** ۱۱.
**۰۸/۲۰:** موج الف و ب تمام؛ CORE باید `/opt/transcriber` و کلون `/srv/smart-org` را به‌روز کند (درخواست از راه PMO). سعید ۰۸/۲۱ در کلاس واقعی می‌سنجد. پس از موج ب سعید می‌تواند منشی زنده را روی 3019 بسنجد (به شرط استقرار نسخه‌ی تازه‌ی سرویس در `/opt` توسط CORE، یا اجرای موقت پورت ۴۰۳۷).

## ۵. حریم خصوصی و حقوقی (✅ پرسش ۲)

| قلم | تصمیم |
|---|---|
| رضایت | تیک «حاضران از ضبط آگاه شدند» پیش از شروع، الزامی، در `consentAt`؛ متن اعلام شفاهی در صفحه. کلاس هم همین |
| محرمانه | `confidential` ⇒ رونویسی محلی (همیشه) و LLM فقط Ollama ی سرور دفتر — هم سؤال زنده، هم استخراج |
| دسترسی | فقط حاضرانِ عضو، دبیر و OWNER؛ صوت با presigned GET کوتاه‌عمر |
| نگه‌داری | صوت ۳۰ روز، متن و صورتجلسه دائم؛ PCM زنده ذخیره نمی‌شود (فقط متن) |
| مدل‌ها | وزن‌های whisper محلی؛ صوت از سرور دفتر بیرون نمی‌رود |

## ۶. ریسک‌ها

| ریسک | احتمال/اثر | کاهش |
|---|---|---|
| رم 103: مدل مقیم + next-serverها + agentها | زیاد / متوسط | یک نشست زنده، نگهبان پیش از بار، بستن بی‌کاری، `oom_score_adj=1000` روی کارگر |
| زنده کندتر از بی‌درنگ (تأخیر رشد کند) | متوسط / متوسط | پنجره‌ی سقف‌دار، رد تکه‌ی عقب‌مانده، نمایش `lagMs`، سنجش رشته‌ها در کارت ۱ |
| حلقه‌ی تکرار `fa-turbo` روی صوت شلوغ (وارش) | متوسط / متوسط | `condition_on_previous_text=False`، بی `--prompt`، فیلتر تکرار، پنجره‌ی کوتاه؛ متن زنده «خام» برچسب می‌خورد |
| سؤال پیشنهادی بی‌ربط یا تکراری | متوسط / کم | خلاصه‌ی جاری در ورودی، حذف شبیه‌ها، ≤۳ در هر دور، دکمه‌ی رد |
| ضبط موبایل با خاموشی صفحه قطع شود | متوسط / متوسط | Wake Lock + هشدار؛ آرشیو قطعه‌ای |
| کیفیت رونویسی اسم و عدد | زیاد / زیاد | پاس دوم `fa-large`، انسان در حلقه، `quote`+`quoteTs` |
| خیال‌بافی LLM در صورتجلسه | متوسط / زیاد | فیلتر `quote`، پیش‌نویس، تأیید انسانی |
| انتقال `voice-input` به core چت را بشکند | کم / متوسط | نام مستعار route، کارت ۳ رفتار را عیناً نگه می‌دارد، تست مرورگر کارت ۱۱ |
| استقرار `/opt` به CORE وابسته است | قطعی / کم | پورت ۴۰۳۷ آزمایشی؛ درخواست زودهنگام از راه PMO |

## ۷. آنچه ساخته نمی‌شود (فاز ۱)

تشخیص گوینده · اپ تازه یا سرویس LLM تازه · API مستقیم Anthropic · ربات گروه · نوشتن در Desk ی ERPNext ·
تغییر `transcribe.py`/`jalase.sh`/`live.py` (در aatilis_ops می‌مانند) · دیکته‌ی جریانی (فاز ۱ب) · تکلیف کلاس ⇒ Task.

## ۸. پرسش‌ها برای سعید

**دور اول (۰۸/۲۰، همه بله):** ۱) دامنه — بله، **به‌اضافه‌ی منشی زنده حین جلسه**؛ ۲) حریم (رضایت، ۳۰ روز، حاضران+OWNER، محرمانه=Ollama) — بله؛
۳) کانال (اعلان + صورتجلسه + Task؛ بله/ایتا فاز ۲) — بله؛ ۴) مدل (Claude برای خلاصه، `fa-large` روی سرور دفتر، صوت وارش برای آزمون) — بله.

**دور دوم (SMO-M49، ۰۸/۲۰، از راه PMO؛ تا جواب، طبق پیشنهاد جلو می‌رویم):**
1. صوت تستی: `scp ~/jalase/varash/jalase.wav` از لپ‌تاپ به سرور دفتر (`/opt/transcriber/fixtures/` یا هر مسیر)؟ — *پیشنهاد: همین وارش.*
2. سؤال پیشنهادی هر ~۳۰s با ایستگاه Claude (~۳۶۰k توکن/ساعت داخل سقف)، محرمانه با Ollama؟ — *پیشنهاد: بله.*
3. دیکته‌ی پنل: `@atlas/voice` در core؛ فاز ۱ کلیپی در چت، شرح تسک و یادداشت جلسه؛ جریانی بعداً؟ — *پیشنهاد: بله.*
4. کلاس: میکروفون + صدای تب مرورگر برای کلاس آنلاین؛ خروجی جزوه/واژگان/سؤال، بی Task؟ — *پیشنهاد: بله.*
