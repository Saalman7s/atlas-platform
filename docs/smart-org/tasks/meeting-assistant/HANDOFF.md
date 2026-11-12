# HANDOFF — دستیار جلسات و کلاس (SMO-M56 ⇒ جانشین)

> ۱۴۰۵/۰۸/۲۱ (SMO-M53؛ پیشین SMO-M49 ۰۸/۲۰) · کارت‌های این نوبت: `PACK.md` + `cards/` · برنامه: `PLAN.md` (نسخه‌ی ۲، e99509d3) · حساب saeed · مخزن atlas-platform، `main`.

## وضع کارت‌ها

| # | وضع | کامیت‌ها |
|---|---|---|
| ۱ سرویس جریانی (`/live`) | ✅ و **مستقر روی 4036** (CORE-M73، بکاپ `app.bak-core-m73`) | be2de363, 28d789fd, 4dbd1b70, de25a347 |
| ۲ Prisma (۵ جدول، migration `20261110221735_meetings`، اعمال‌شده روی DB ی dev) | ✅ | 62e29f25 |
| ۳ `@atlas/voice` (دیکته‌ی مشترک؛ چت رویش) | ✅ | f94644a2 |
| ۴ API جلسه + حلقه‌ی زنده + سؤال پیشنهادی | ✅ + رفع ایستگاه مسیر ۱ | a37e53db, 4a9478d8, **734a40d1** |
| ۵ UI زنده (جلسه / کلاس-آموزش‌دادن / کلاس-آموزش‌گرفتن، میکروفون یا صدای تب) | ✅ | 3c45cb71 |
| ۶ پاس دوم `fa-large` + آرشیو صوت | ✅ کد؛ سرویس `/jobs` **هنوز در `/opt` مستقر نیست** (درخواست به PMO/CORE رفت ۰۸/۲۱) | 49575616, 7778cb93, 1a321283 (6a), cc9a3e1f (6b), c57e0839 (6c), 4bfb3f08 (6d) |
| ۷ استخراج پس از جلسه (خلاصه، مصوبه، تسک، جزوه، واژگان؛ ضد خیال‌بافی) | ✅ + رفع ایستگاه | f2386486, 261fca51, 0f00b1be |
| ۸ UI بازبینی (خلاصه، مصوبه/تسک ویرایشی، متن با پخش از ثانیه، جزوه) | ✅ tsc؛ سعید نسنجیده | fb846f3c (8a), 54313361 (8b), dbea7042 (8c، یک کلاینت S3) |
| ۱۰ نگه‌داری ۳۰ روز + دیکته روی شرح تسک | ✅ (یونیت systemd نصب نشده) | 38956471, 684473fd, d8ce76a7 |
| ۹، ۱۱–۱۳ | ⬜ | — |

## سنجیده‌شده (نه ادعا)

- سرویس روی 103: fa-large میانه‌ی ۵٫۰s برای هر تکه‌ی ۱۰ثانیه‌ای (p90 ۵٫۵s، ۴ رشته، ۳٫۰G مقیم). جدول در `services/transcriber/README.md`. صوت تست: FLEURS تمیز، **نه جلسه‌ی شلوغ**.
- پنل 3019 (کلون `/srv/smart-org`، روی 734a40d1): ورود، ساخت جلسه‌ی CLASS_LEARN، ۶ تکه با فاصله‌ی واقعی ⇒ همه ۲۰۰، lag ثابت ~۵s، متن فارسی در `MeetingLiveSegment`. سؤال پیشنهادی پس از رفع 734a40d1 مستقیم روی همان جلسه: ۹ پیشنهاد + خلاصه، `llmRoute=CLAUDE_CODE_OWNER`. **سؤال پیشنهادی از راه خود 3019 پس از sync دوباره سنجیده نشده.** جلسه‌های تست: `cmwbmw7ox0001eq9y65ayo43d`، `cmwbn1kzt0006eq9y6sm1gnus`.
- tsc اپ سبز؛ چک‌ها: `services/transcriber/__checks__/{run,live,host-memavail}` سبز؛ `lib/meetings/__checks__/{live,extract}.check.ts` سبز (با `.env.local`).

## کار بعدی (به ترتیب) — جانشین SMO-M53

> ## وضع SMO-M56 (۱۴۰۵/۰۸/۲۲، redman) — زنجیره‌ی کد ورود بسته شد
>
> - ✅ 8a (03b9b91e، 1832a04c، 18c3f674، a6725db1)، 12 (9d678297 migration `20261112002336_messenger_cursor_text`، c6b9f166، 6f270cd6، 50b32f7a)، **13 سفیر API v3** (ee0b421d، b6656cbb؛ `api-access-key` + `bot_id`، env `SMART_ORG_BALE_SAFIR_API_KEY|BOT_ID` از `~/.config/atlas-secrets/smart-org-bale-safir.env`)، 8b (e24e5558). همه‌ی کارت‌های fixes-0821 بسته‌اند.
> - dev 3019 روی 6d8575b4 (CORE-M77، env در `/etc/atlas/smart-org-panel.env`). تست ورود ۰۸/۲۲ 04:23: ورود ⇒ `/dashboard/overview` ✅، کادر بله/روبیکا ✅. via=SMS، چون سفیر گفت «phone number is not bale user» (کلید پذیرفته شد) و ربات‌ها پیوند نداشتند. **سفیر با شماره‌ی واقعی بله سنجیده نشده.**
> - ✅ prod روی smo-prod-15 = 6d8575b4 (CORE-M77، ۰۸/۲۲). migration `messenger_cursor_text` روی `smart_org_prod` اعمال شد، env در `smart-org-panel-prod.env`. برگشت: `smo-prod-rollback-18` (= 386925ea)، با پشتیبان DB `smart_org_prod-pre-smo-prod-15-20261112-0425.sql`.
> - **دور دوم (سعید ۰۸/۲۲):**
>   - حفره: اتصال بله با شماره‌ی دیگر پذیرفته می‌شد. ⇒ اتصال فقط پس از ورود، از «حساب کاربری ⇒ امنیت».
>   - کانال کد برای هر کاربر (`User.loginCodePreference`).
>   - کل بخش حساب شبک آمد، بی بخش‌های شبکه‌ی اجتماعی.
>   - به‌جای «ربات»: «دستیار سازمان در بله/روبیکا».
>   - کارت‌ها: 14 (888951e6، b0ee9283، 6b63a6e6؛ migration `20261112012504_user_login_code_preference` همه‌ی پیوندها را پاک می‌کند)، 15 (9682ccda)، 16 (c9a85ec9)، 17 (626621be، 79b3f677، e71e0225، ad95f933).
>   - ✅ استقرار چهارم: dev و prod روی smo-prod-16 = c12388e7 (CORE-M77، با تأیید سعید). روی prod پیوندها پاک شدند (MessengerLink ۱⇒۰، MessengerLinkToken ۷⇒۰). برگشت: `smo-prod-rollback-19` (= 6d8575b4)، با dump ی `smart_org_prod-pre-smo-prod-16-20261112-1550.sql`. **دامنه‌ی ورود بسته شد.**
>   - به‌زودی‌ها (نیازمند مدل): نشست‌ها، دستگاه‌ها، لاگ امنیت، تغییر رمز، آواتار، ترجیح اعلان.
>   - کار Ollama ی PMO به نوبت تازه‌ی SMO سپرده شد.
> - تله: gate ی `flow-check.mjs` روی 3019 بی دسترسی `svc-smart-org` شکست می‌خورد (`could not parse pid`) ⇒ sha را از CORE بگیر و gate را رد کن. فیلدهای ورود با برچسب «موبایل» و «رمز عبور» پیدا می‌شوند، نه `input[name=mobile]`. چک `delivery.check.ts` به `SMART_ORG_DATABASE_URL` در shell نیاز دارد، وگرنه بی‌صدا هنگ می‌کند.
> - باز برای سعید: سنجش سفیر با شماره‌ی خودش. ربات جدای «سازمان هوشمند» به‌جای ربات شبک. کارهای بعدی دستیار جلسات (بخش زیر، بند ۲ به بعد).
>
> ## وضع SMO-M55 ⇒ SMO-M56 (۱۴۰۵/۰۸/۲۲، جابه‌جایی به ایستگاه redman به خواست سعید)
>
> **تصمیم سعید ۰۸/۲۲، زنجیره‌ی کد ورود:** سفیر بله (با موبایل، بی start؛ در تست سعید هزینه کم نکرد) ⇒ ربات بله (فعلاً ربات **شبک**، بعداً ربات «سازمان هوشمند»؛ فقط اگر کاربر پیوند دارد) ⇒ ربات روبیکا `@AiOrgBot` ⇒ پیامک. اگر پیامک هم نشد ⇒ «برنامه بعداً». سعید: «این موضوع را الان تکمیل کن و ببند». ربات‌ها همه‌کاره‌اند (کد، اعلان، بعداً دستور).
> - ✅ کارت 6 (bb416a94)، 7 (291cf1e0، migration `messenger_login`)، 9 (f3e013ac)، 10 سفیر (65c58614)، 11 روبیکا (72323ce4؛ deep link `https://rubika.ir/AiOrgBot?st=<payload>`، `aux_data.start_id`).
> - 🔄 **8a** (زنجیره در `lib/messenger/delivery.ts`، sync ی بله با قواعد ربات مشترک، status، otp.ts). کارگر اول فقط 03b9b91e را زد (وابستگی و lockfile). کارگر دوم زیر سشن SMO-M55 در حال اجراست و SMO-M55 نتیجه‌اش را با پیام به SMO-M56 می‌دهد. پیش از واگذاری بعدی `git log -- apps/smart-org/lib/messenger` را بسنج.
> - ⬜ بعد **12** (روبیکا در زنجیره، `cursorText`، آرایه‌ی `links`)، بعد **8b** (UI). سپس یک بار impl-tester روی 3019، که فقط با env ی واقعی معنا دارد.
> - **استقرار سوم** (پس از 8b، از راه PMO برای CORE):
>   - migration های `messenger_login` (روی prod اعمال‌شده) و `messenger_cursor_text` (کارت 12).
>   - **build ی `@atlas/messenger` و `@atlas/sms`** (main به `dist` اشاره می‌کند و dist در git نیست).
>   - env روی dev و prod: سفیر `SMART_ORG_BALE_SAFIR_CLIENT_ID|SECRET` (همان اعتبار شبک)، ربات بله `SMART_ORG_BALE_BOT_TOKEN|USERNAME` با `SHARED=1` (ربات شبک)، روبیکا `SMART_ORG_RUBIKA_BOT_TOKEN|USERNAME`. مقدار روبیکا در `~/.config/atlas-secrets/smart-org-rubika.env` (600، saeed) است و نباید در مخزن یا پیام بیاید.
> - prod: smo-prod-14 = 386925ea (CORE-M76). S3 و `/jobs` روی dev سنجیده و سالم است (جلسه `cmwcrbkx700012e9ywcn0ah9m`). جزوه‌ی کلاس سنجیده نشده. تایمر station-auto-move روی prod فعال است.
> - نشست‌های باز: SMO-M37 و SMO-M42 blocked‌اند و تصمیمشان با سعید است، از راه PMO.
> - تله: کارگر impl-build روی 8a در ~۸۰ فراخوانی سقف خورد ⇒ هر کامیت یک لایه. resume ی کارگر بالای ۱۰۰k نه.

0. **رفع‌های ۰۸/۲۱ سعید** — بسته‌ی `docs/smart-org/tasks/fixes-0821/PACK.md`. انجام‌شده: 1 ترتیب چت (d9ac283b)، 2 سایدبار بخش‌محور + فرود روی داشبورد (2e0773a6)، 3 ارسال خودکار کد (ed84155c). 4 (سفیر، cfeec368) را سعید رد کرد و 5 لغو شد. **باز، به ترتیب:** کارت‌های 6 (`@atlas/messenger` + برگرداندن سفیر)، 7 (Prisma) و 9 (Badge «به‌زودی» ی Metronic) موازی بروند، بعد 8 (جریان ورود با start). کارت‌ها نوشته شده‌اند و هیچ‌کدام واگذار نشده‌اند.
   - تصمیم‌های سعید (۰۸/۲۱): ربات بله + start، بی هزینه و **بی پشتیبان پیامک**. کاربر باید حساب بله داشته باشد. مشتری بعداً بله یا روبیکا را انتخاب می‌کند و workspace ی `aatilis` بله است. «به‌زودی» تأیید شد، با الگوی Metronic. «همه‌چیز با prod برود».
   - **پرسش باز برای سعید:** توکن ربات. «ربات شبک» به‌روزرسانی‌هایش را خود بک‌اند شبک با `getUpdates` می‌خواند (`shaback/backend/tests/test_bale_connect.py`)، پس دو مصرف‌کننده update های هم را می‌برند. پیشنهاد: یک ربات جدا برای سازمان هوشمند. کد کارت 6/8 به ربات خاصی وابسته نیست و توکن را از env می‌گیرد.
1. **prod:** سعید در چت PMO تأیید کرد. PMO استقرار prod روی 8a1daf9c را (پس از dev ی `/jobs`) به CORE (aa6db9e5) داد و تگ را خبر می‌دهد. پس از کارت‌های 6–9، **استقرار دوم را خودت از PMO بخواه**؛ env ی ربات بله و `migrate deploy` را هم در درخواست بنویس.
2. **سعید: «جابه‌جایی ایستگاه در prod نیست؛ بسنج همه‌ی امکانات بروند».** پیشنهاد: impl-scout، dev (3019، `/srv/smart-org`) را با prod (3029، `/srv/smart-org-prod`) مقایسه کند: یونیت‌های systemd (`station-auto-move.py`، `claude-usage-collector.py`)، کلیدهای env و cron. فهرست کمبودها را از PMO برای CORE بفرست.
3. بازخورد تست کلاس ۰۸/۲۱ و استقرار dev ی `/jobs` (CORE) — بالاتر.
4. کارت ۹ ی جلسه‌ها (پس از ماژول دوم)، ۱۱ (تست مرورگر)، دروازه‌ی prod.

## تله‌ها

- `/opt/transcriber` و کلون `/srv/smart-org` مال root هستند ⇒ هر استقرار از راه PMO و CORE. پورت آزمایشی ۴۰۳۷ مال saeed است. هیچ فایلی زیر `/tmp/transcriber-*` نگذار؛ `run.js` نبودِ آن‌ها را چک می‌کند.
- هر فراخوانی LLM پس‌زمینه روی مسیر ۱ (`CLAUDE_CODE_OWNER`) باید ایستگاه را از `requireRouteOneAccess` بگیرد، وگرنه gateway خطای `unknown Claude Code station` می‌دهد.
- کارگرهای impl-build در این کار دو بار به سقف ابزار (~۹۰) خوردند ⇒ هر کارت ≤ یک لایه.
- `.env.local` اپ یک خط غیر env دارد (خط ۷). `set -a; . ./.env.local` هشدار می‌دهد ولی کار می‌کند.
- «پایان» روی سرویس بی `/jobs`: finish ۲۰۰ می‌دهد، جلسه `UPLOADED` می‌ماند، و از 4bfb3f08 پیام فارسی نشان داده می‌شود. چیزی نمی‌شکند.
- `wave-runner` نمی‌تواند کارگر متوقف‌شده را resume کند (SendMessage ندارد) و `impl-metronic` را هم ندارد ⇒ کارگرها را مستقیم بفرست، کارت UI ⇒ impl-feature با «مرجع Metronic وفادار».
- کارگری (6d) بی‌اجازه `ledger.sh claim` زد و ردیف SMO-M54 ساخت (بسته شد، 2ca992ab) ⇒ در پرامپت بنویس «ledger.sh نزن».
- روی 103 `ffmpeg` نیست؛ 6c از wheel ی `imageio-ffmpeg` در `$CLAUDE_JOB_DIR/tmp` استفاده کرد. fa-large فقط در `/opt/transcriber/models` هست (`AATILIS_WHISPER_DIR`).
- impl-scout در ۲۰ نوبت تمام می‌شود و بی جواب می‌ایستد ⇒ با SendMessage بگو «همین حالا جواب بده».
