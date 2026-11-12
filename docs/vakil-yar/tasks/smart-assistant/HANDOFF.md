# دستیار هوشمند وکالت‌خانه — تحویل VKL-M11 (۱۴۰۵/۰۸/۲۱)

## وضع (VKL-M11)
- **prod روی `baf00240`، سالم و سنجیده** (ورود، دستیار، کارت تأیید، گفت‌وگوهای ذخیره‌شده؛ migration `20261112110213_assistant_chats` اعمال شد).
- رفع build: `@atlas/voice/client|server` در `paths` ی `apps/vakil-yar/tsconfig.json` نبود (`f90d2709`). **تله:** با `injectWorkspacePackages` نصب در ایمیج پیش از کپی سورس است ⇒ هر بسته‌ی `@atlas/*` تازه باید در tsconfig paths ی اپ بیاید.
- «جلسه تنظیم کن/قرار بذار» ⇒ کار بی‌پرونده؛ پرونده فقط با کلمه‌ی «پرونده» یا شماره؛ CourtSession فقط با دادگاه/رسیدگی/دادرسی + پرونده‌ی صریح. «امروز/فردا/پس‌فردا/روز هفته» در کد (`relativeDay`) حساب می‌شود، نه مدل (`lib/ai/actions.ts`).
- میکروفون: `components/voice-input.tsx` روی `DictationButton` (همان smart-org). روی https (prod) ضبط واقعی؛ dev http ⇒ انتخاب فایل. امن کردن dev = دامنه‌ی https هاب مثل nightly.smart (کار CORE)، انجام نشد.
- گفت‌وگوها: `AssistantChat`/`AssistantMessage` (tenant+membership)، API `app/api/assistant/chats`، ستون دوم Metronic کنار سایدبار مشکی demo1 جمع‌شده (`components/layouts/sidebar/assistant-chats*.tsx`، تصمیم در `dashboard-layout.tsx` با نشانگر `vy-assistant-collapsed`). سعید: سایدبار مشکی بماند، فقط ستون دوم اضافه شود.
- منو: آیکون text-lg (Metronic HTML demo1)، عنوان ۱۵px برای Vazirmatn؛ نشان کوچک «و» در حالت جمع. سعید گفت smart-org هم ریز است ⇒ پیشنهاد به SMO.

## باز
- پایان ارائه (وقتی سعید گفت): `systemctl --user stop vakil-yar-dev` و برداشتن `vakil-yar` از `~/.config/dev-idle-reaper/keep`.
- بدهی DRY: ستون گفت‌وگو و قاب چت ⇒ بسته‌ی core با SMO؛ تست موبایل (flow-check viewport ندارد) انجام نشد.
- `rename-and-delete` در `wave-m11.json` گاهی ناپایدار (کلیک اول منوی «…»).

---

# دستیار هوشمند وکالت‌خانه — تحویل VKL-M10 (۱۴۰۵/۰۸/۲۱)

## وضع
- **prod (`https://vekalat-khaneh.ir`) روی `8d46c8cf`، سالم:** گفت‌وگوی دستیار (`/dashboard/assistant`) و یادداشت ⇒ صورت‌جلسه (`/dashboard/voice`) با Ollama (bonyad1 gemma3 از درگاه `192.168.2.11:11400`). ورود تست: `09120000090`، رمز در `~/داده/وکالتخانه-یوزرهای-تست-production.md`.
- **dev (`192.168.2.11:3010`) روی `43b1028d`، کامل و سنجیده:** به‌علاوه‌ی (۱) ثبت اقدام با یک جمله («۲۸ آبان ساعت ۱۰ کارشناسی پرونده‌ی … را ثبت کن») ⇒ کارت تأیید ⇒ `ChecklistItem` (task) یا `CourtSession` (session)، (۲) میکروفون با `@atlas/voice` (DictationButton) و `app/api/voice/transcribe`.
- **🔴 deploy ی `43b1028d` شکست:** `Module not found: Can't resolve '@atlas/voice/client'` در build ی Docker روی LXC 102 (لاگ `server01:/var/log/build-vakil-yar.log`). روی dev resolve می‌شود؛ lockfile ورودی `@atlas/voice` را برای vakil-yar دارد. حدس: `turbo prune` یا `injectWorkspacePackages` در ایمیج — مقایسه کن با build ی smart-org که همین بسته را دارد. بعد از رفع: `bash ~/projects/aatilis_ops/اسناد/فنی/سرور\ دفتر/scripts/vakil-yar-deploy.sh <sha>`.
- env ی prod **از قبل آماده است:** `VAKIL_YAR_OLLAMA_*` و `VAKIL_YAR_TRANSCRIBER_URL=http://192.168.2.11:4037` و `VAKIL_YAR_TRANSCRIBER_TOKEN` در `/data/vakil-yar/.env` و بلوک environment در `docker-compose.override.yml` (بکاپ‌ها در `/data/vakil-yar/backups/*.bak-vkl-m10`).

## میزبان (همه با تأیید سعید در چت VKL-M10)
- relay ی `transcriber-lan.service` (systemd user ی saeed روی dev): `socat TCP4-LISTEN:4037,bind=192.168.2.11,range=192.168.2.20/32 ⇒ 127.0.0.1:4036`. فقط LXC 101؛ Bearer لازم است. توکن رونویس: `~/.config/atlas-secrets/transcriber.env` (CORE-M77).
- توکن تازه‌ی درگاه Ollama برای prod در `~/.config/ollama-gw/tokens`.
- `vakil-yar` در `~/.config/dev-idle-reaper/keep` اضافه شد ⇒ بعد از ارائه بردار و `systemctl --user stop vakil-yar-dev`.

## تله‌ها
- gemma3 4B: پرسش عمومی حقوقی (مهلت/ماده) گاهی غلط؛ «امروز» را گاهی اشتباه می‌گیرد. تطبیق پرونده و تاریخ در `lib/ai/actions.ts` عمداً قطعی است (مدل ردیف پرونده را اشتباه می‌گرفت).
- `dev-ctl up vakil-yar` واحد systemd ندارد ⇒ `systemd-run` ی HANDOFF لندینگ.
- بدهی DRY: قاب پیام، Markdown و composer در `ai-chat.tsx` الگوی چت smart-org است؛ باید به بسته‌ی core (مثلاً `@atlas/chat-ui`) برود، با هماهنگی SMO.

## خواسته‌های تازه‌ی سعید (۱۴۰۵/۰۸/۲۱، بعد از دیدن dev) — کار جانشین، به این ترتیب
1. **میکروفون به‌جای ضبط، فایل می‌خواهد.** علت: `DictationButton` روی صفحه‌ی ناامن (http ی `192.168.2.11:3010`) به حالت انتخاب فایل می‌رود (`recorder.secure`). روی prod (https) ضبط واقعی دارد. یا dev را روی https/origin امن ببر (ببین smart-org روی 3019 چطور امن است) یا در ارائه از prod استفاده کن. رفتار و ظاهر را با composer ی smart-org (`voice-input.tsx`) یکی کن.
2. **«جلسه تنظیم کن» نباید دنبال پرونده بگردد.** جلسه/قرار ممکن است بی‌پرونده باشد. در `lib/ai/actions.ts`: پیش‌فرض task (یا رویداد تقویم) بی‌پرونده؛ فقط «جلسه‌ی دادگاه/رسیدگی» با پرونده‌ی صریح ⇒ `CourtSession`. پرونده را فقط وقتی کاربر صریحاً نام برد وصل کن (حدس از روی کلمات عام نه).
3. **فهرست گفت‌وگوها در نوار کناری، مثل smart-org.** ورود به دستیار ⇒ منوی اصلی جمع شود (حالت آیکون، دکمه‌اش هست) و یک نوار دوم با فهرست گفت‌وگوها باز شود (الگو: `apps/smart-org/components/layouts/sidebar/sidebar-chats.tsx`). لازمه: ذخیره‌ی گفت‌وگوها (مدل Prisma ی `AssistantChat`/`AssistantMessage` با اسکریپت‌های `packages/core/database`)؛ الان حافظه فقط سمت مرورگر است.
