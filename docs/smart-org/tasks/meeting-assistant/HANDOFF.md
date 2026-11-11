# HANDOFF — دستیار جلسات و کلاس (SMO-M49 ⇒ جانشین)

> ۱۴۰۵/۰۸/۲۰ · برنامه: `PLAN.md` (نسخه‌ی ۲، e99509d3) · حساب saeed · مخزن atlas-platform، `main`.

## وضع کارت‌ها

| # | وضع | کامیت‌ها |
|---|---|---|
| ۱ سرویس جریانی (`/live`) | ✅ و **مستقر روی 4036** (CORE-M73، بکاپ `app.bak-core-m73`) | be2de363, 28d789fd, 4dbd1b70, de25a347 |
| ۲ Prisma (۵ جدول، migration `20261110221735_meetings`، اعمال‌شده روی DB ی dev) | ✅ | 62e29f25 |
| ۳ `@atlas/voice` (دیکته‌ی مشترک؛ چت رویش) | ✅ | f94644a2 |
| ۴ API جلسه + حلقه‌ی زنده + سؤال پیشنهادی | ✅ + رفع ایستگاه مسیر ۱ | a37e53db, 4a9478d8, **734a40d1** |
| ۵ UI زنده (جلسه / کلاس-آموزش‌دادن / کلاس-آموزش‌گرفتن، میکروفون یا صدای تب) | ✅ | 3c45cb71 |
| ۶ پاس دوم `fa-large` + آرشیو صوت | ◐ سرویس `/jobs` (49575616، **مستقر نیست**)؛ پنل: routes ی parts/finish/upload، transcript-job واقعی، «پایان» ⇒ finish (7778cb93) | باقی ⇒ کارت ۶ج پایین |
| ۷ استخراج پس از جلسه (خلاصه، مصوبه، تسک، جزوه، واژگان؛ ضد خیال‌بافی) | ✅ + رفع ایستگاه | f2386486, 261fca51, 0f00b1be |
| ۸–۱۳ | ⬜ | — |

## سنجیده‌شده (نه ادعا)

- سرویس روی 103: fa-large میانه‌ی ۵٫۰s برای هر تکه‌ی ۱۰ثانیه‌ای (p90 ۵٫۵s، ۴ رشته، ۳٫۰G مقیم). جدول در `services/transcriber/README.md`. صوت تست: FLEURS تمیز، **نه جلسه‌ی شلوغ**.
- پنل 3019 (کلون `/srv/smart-org`، روی 734a40d1): ورود، ساخت جلسه‌ی CLASS_LEARN، ۶ تکه با فاصله‌ی واقعی ⇒ همه ۲۰۰، lag ثابت ~۵s، متن فارسی در `MeetingLiveSegment`. سؤال پیشنهادی پس از رفع 734a40d1 مستقیم روی همان جلسه: ۹ پیشنهاد + خلاصه، `llmRoute=CLAUDE_CODE_OWNER`. **سؤال پیشنهادی از راه خود 3019 پس از sync دوباره سنجیده نشده.** جلسه‌های تست: `cmwbmw7ox0001eq9y65ayo43d`، `cmwbn1kzt0006eq9y6sm1gnus`.
- tsc اپ سبز؛ چک‌ها: `services/transcriber/__checks__/{run,live,host-memavail}` سبز؛ `lib/meetings/__checks__/{live,extract}.check.ts` سبز (با `.env.local`).

## کار بعدی (به ترتیب)

1. **سعید ۰۸/۲۱ در کلاس واقعی تست می‌کند** (منوی «جلسه‌ها و کلاس‌ها»). بازخوردش از راه PMO می‌رسد ⇒ اول همان. نکته: کلون 3019 روی 734a40d1 است، پس 0f00b1be و 7778cb93 را ندارد. قبل از sync ی دیگر بسنج که «پایان» ⇒ `/finish` روی سرویس بی `/jobs` (۴۰۴) فقط پیام فارسی بدهد و چیزی نشکند.
2. **کارت ۶ج** (impl-build؛ دو کارگر قبلی به سقف ابزار خوردند ⇒ کارت را خرد کن): (الف) سیم‌کشی آرشیو MediaRecorder ی ۶۰ثانیه‌ای در `start()/stop()` ی `use-live-recorder.ts` (helperها هست، call site نه) بدون اینکه حلقه‌ی زنده را کند کند؛ (ب) `services/transcriber/__checks__/jobs.check.js` با S3 جعلی + README ی `/jobs` و Deploy؛ (ج) اجرای واقعی روی ۴۰۳۷ (۵ دقیقه، قطعه‌های ۶۰s، fa-large، RTF)؛ (د) `.env.example`: `SMART_ORG_MEETINGS_BUCKET`، `SMART_ORG_TRANSCRIBER_JOB_MODEL`. بعد درخواست deploy از CORE (از راه PMO): `jobs.js`، `s3-client.js`، `server.js` + env های S3 در `/etc/atlas/smart-org-transcriber.env`.
3. کارت ۸ (UI بازبینی: تب‌ها، جدول تسک، پخش از ثانیه، جزوه) و ۱۰ (نگه‌داری ۳۰ روز + دیکته روی شرح تسک PM).
4. کارت ۹ (پس از ماژول دوم)، بعد کارت ۱۱ (تست مرورگر یک‌باره)، بعد دروازه‌ی prod با سعید.

## تله‌ها

- `/opt/transcriber` و کلون `/srv/smart-org` مال root هستند ⇒ هر استقرار از راه PMO و CORE. پورت آزمایشی ۴۰۳۷ مال saeed است. هیچ فایلی زیر `/tmp/transcriber-*` نگذار؛ `run.js` نبودِ آن‌ها را چک می‌کند.
- هر فراخوانی LLM پس‌زمینه روی مسیر ۱ (`CLAUDE_CODE_OWNER`) باید ایستگاه را از `requireRouteOneAccess` بگیرد، وگرنه gateway خطای `unknown Claude Code station` می‌دهد.
- کارگرهای impl-build در این کار دو بار به سقف ابزار (~۹۰) خوردند ⇒ هر کارت ≤ یک لایه.
- `.env.local` اپ یک خط غیر env دارد (خط ۷). `set -a; . ./.env.local` هشدار می‌دهد ولی کار می‌کند.
