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
