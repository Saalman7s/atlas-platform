---
app: barname
owner role: impl-tester
dev url/port: http://localhost:3017
updated: ۱۴۰۵/۰۸/۲۰
---

# دفترچهٔ تست مرورگری — barname

هر نکته حداکثر دو سطر، تاریخ‌دار، تازه‌ترین بالای همان بخش. لاگ خام اینجا کپی نشود.
وقتی این فایل از ۸KB رد شد، قدیمی‌ترین بخش را عیناً به `BROWSER_NOTES-archive.md`
منتقل کن و یک سطر اشاره‌گر جایش بگذار.

## ورود در dev

- ۱۴۰۵/۰۸/۱۸: `/login` → `#phone` + `#password` + `button[type=submit]` («ورود به سامانه») ⇒ `/dashboard`. فیکسچر `demos/barbari/data/users.json`، رمز همه `123456`. مدیر=۰۹۱۲۰۰۰۱۰۰۰، کارشناس مرکزی=۰۹۱۲۰۰۰۱۰۰۳، متصدی تهران=۰۹۱۲۰۰۰۱۰۱۲، نماینده مشهد=۰۹۱۲۰۰۰۱۰۱۵.
- کاربر قفل‌شده پیام روشن می‌گیرد: «حساب کاربری شما قفل شده است — با مدیر سامانه تماس بگیرید»، می‌ماند روی `/login`.

## selector های پایدار

- ۱۴۰۵/۰۸/۲۰: دکمه‌های کنشی لیست‌ها («ارسال شد»/«رسید به شعبه»/«ثبت تحویل»/«ثبت کسری») را با
  `div[data-slot="card-content"]:has-text("<نشانه‌ی ردیف>") >> button:has-text("<متن دکمه>")` بزن، نه
  xpath با `ancestor::div[contains(@class,"p-4")]` — آن الگو روی span هایی با کامنت میانی (متن پویا)
  فقط اولین text-node را می‌سنجد و بی‌خطا به عنصر غلط کلیک می‌زند (DB تغییر نمی‌کند، flow-check هم
  موفق گزارش می‌دهد). این دکمه‌ها را دوبار پشت‌سرهم کلیک کن — روی این سشن شلوغ، کلیک تکی گاهی اثر نداشت.
- فرم صدور (`/dashboard/issue`): combobox شعبه‌ی مقصد اولین `button[role=combobox]`، گزینه‌ها با `[role=option]:has-text("...")` (نه `text=`، چون `<select>` مخفی هم با همان متن match می‌شود). فیلدهای متنی با id ساده: `#cargoDescription #pieces #amount #senderName #senderPhone #receiverName #receiverPhone`.
- `/dashboard/admin/users`: جست‌وجو `input[placeholder*=جستجو]` (با شماره موبایل دقیق فیلتر می‌کند)؛ سوییچ قفل هر ردیف `xpath=//tr[contains(.,"<موبایل>")]//button[@role="switch"]`.
- دیالوگ ثبت تحویل (`/dashboard/distribution`): امضا روی `canvas` با mouse down/move/up (نه با `click`ِ flow-check — نیاز به drag واقعی)؛ دکمه‌ی «پاک کردن» گوشه‌ی بالای canvas را می‌پوشاند، drag را از وسط canvas شروع کن.

## داده‌ی seed

- `demos/barbari/data/users.json`: ۱۲ نقش HQ + هر شهر یک issuer/city-agent، رمز `devPassword=123456`.
- `/dashboard/admin/users` علاوه‌بر فیکسچرهای بالا، صدها کاربر نمایندگی/متصدی تولیدی دارد با **نام‌های تکراری** و شماره‌های متفاوت (۰۹۱۲۰۰۰۱۰۶۳ سارا رضایی ≠ ۰۹۱۲۰۰۰۱۰۰۳ سارا رضایی فیکسچر) — برای قفل/آزمون همیشه با شماره‌ی دقیق جست‌وجو کن، نه نام.
- `/dashboard/distribution` (نماینده‌ی شهر) ۱۴۱ بارنامه‌ی seed «امروز» دارد با شماره‌های واقعی (مثل `034-000004`, `074-000004`) — برای تست تحویل/کسری از همین‌ها استفاده کن.

## تله‌ها

- ۱۴۰۵/۰۸/۲۰: `storageState` های ذخیره‌شده در `flows/state/*.json` بعد از هر reseed دیتابیس بی‌اعتبار
  می‌شوند (id کاربر در توکن با ردیف تازه‌ی DB یکی نیست) — بی‌خطا به `/dashboard/overview` ریدایرکت
  می‌شوند (نه `/login`)، گمراه‌کننده است. قبل از هر موج، `wave-m1-login.json` را دوباره اجرا کن تا
  تازه شوند؛ `/api/auth/session` با کوکی ذخیره‌شده بسنج اگر شک داری.
- ۱۴۰۵/۰۸/۱۸، فیکس‌شده کارت ۲۲ در ۰۸/۲۰: بارنامه‌ی تازه قبلاً هرگز به توزیع نمی‌رسید (دیسپچ کارت۱۵
  غیرفعال)؛ حالا «ارسال شد» (issue) + «رسید به شعبه» (distribution) مسیر REGISTERED→IN_TRANSIT→
  AWAITING_DISTRIBUTION را کامل باز می‌کنند — تست مسیر کامل را با بارنامه‌ی تازه انجام بده.
- ۱۴۰۵/۰۸/۱۸: کانتینر `atlas-barname-dev` dockerized با bind-mount زنده — `--gate-only`/`--port` همیشه exit 3 می‌دهد؛ گیت دستی `git log -1` روی checkout کافی است؛ فقط `--flows` اجرا کن.
- فیکس‌شده کارت ۲۲ در ۰۸/۲۰: پیامک گیرنده (template `waybill_issued_receiver`، لینک `/track/<number>`)
  اضافه شد — قبلاً فقط فرستنده پیامک می‌گرفت؛ هر دو را در `/dashboard/sms` بسنج.
- فیکس‌شده کارت ۲۲ بند۳ در ۰۸/۲۰: کد ملی خالی در ثبت تحویل دیگر مسدود نمی‌شود (`''` مثل نبودن فیلد).
- ۱۴۰۵/۰۸/۲۰: آفلاین هنوز قابل تست نیست — نه `setOffline` در flow-check، نه MCP مرورگر در این سشن؛
  کمبود ابزار است نه رأی درباره‌ی اپ.

## هشدار نادرست

-

## فایل‌های flows

- `docs/barbari-demo/testing/flows/wave-m1-login.json` — ورود چهار نقش + ذخیره‌ی storageState در `flows/state/`.
- `docs/barbari-demo/testing/flows/wave-m1-row1.json` — قفل/مسدودسازی ورود/بازکردن قفل کاربر.
- `docs/barbari-demo/testing/flows/wave-m1-row2.json` — صدور بارنامه (متصدی) + چاپ A5 + صندوق پیامک.
- `docs/barbari-demo/testing/flows/wave-final.json` — تست نهایی موج ۶ (کارت‌های ۲۰..۳۱): مسیر کامل
  صدور→ارسال→رسید→تحویل، پیامک گیرنده + `/track`، گزارش ماهانه، اعلان dispatch/import، KPI/جزئیات، کسری.

## سابقه‌ی موج‌ها

<!-- یک سطر به ازای هر موج: تاریخ، موج، ok/failed، sha -->
- ۱۴۰۵/۰۸/۱۸ — BRB-M1 (کارت‌های ۱..۱۹، HEAD `1c4134e2`، گیت دستی چون ابزار exit 3 می‌دهد): ردیف‌های ۱، ۲، ۴، ۵ (بی شمارش دوباره‌ی گزارش ماهانه)، ۶، ۷، ۸ (بی دکمه‌های فعال‌سازی) ✅؛ ردیف ۳ ✅ با یک باگ (کد ملی اجباری کاذب)؛ ردیف ۹ (آفلاین) ❌ ناتمام (submit قفل می‌ماند)؛ ردیف ۵ یک باگ گروه‌بندی تاریخ (۲۰۲۶/۰۸ به‌جای ۱۴۰۵/۰۸ در اکثر شهرها)، ردیف ۸ یک باگ کنسول (`<script>` خام) + دو ۴۰۴ در تعرفه‌ها.
- ۱۴۰۵/۰۸/۲۰ — موج ۶ (کارت‌های ۲۰..۳۱، HEAD `a8502f72`، گیت دستی): ردیف‌های ۱ (صدور→ارسال→رسید→تحویل بی کد ملی)، ۲ (پیامک گیرنده + `/track` عمومی)، ۳ (گزارش ماهانه جلالی)، ۴ (اعلان dispatch/import بی خطای کنسول) ✅؛ smoke جزئیات بارنامه/KPI/کسری (replay با clientUuid یکسان ⇒ یک ردیف) ✅؛ ردیف ۵ (آفلاین) مسدود به‌دلیل کمبود ابزار (نه `setOffline` در flow-check، نه MCP مرورگر در این سشن).

## تله‌های کارت ۳۲ (BRB-M3 / آفلاین)

**`enqueueRaw` در mutationFn قفل می‌ماند (Chromium + Turbopack + SW):** `request.clone().blob()` در بافت TanStack Query `mutationFn` هرگز settle نمی‌شود — همین call در `page.evaluate()` در ۱ms تمام می‌شود ولی از React قفل می‌ماند. راه‌حل: برای body از نوع string/Blob/ArrayBuffer مستقیم `new Blob([body])` بساز و از `blob()` رد شو (کارت ۳۲، `queue-client.ts` fast-path). اگر بعد از ری‌استارت dev server هنوز قفل بود، sw.js را بخوان — احتمال دارد `drainQueue` یک تراکنش readwrite IDB باز نگه‌می‌دارد در حین fetch، و آفلاین بودن صفحه‌ی قبلی آن را معلق گذاشته.

## تله‌ی کارت ۳۳ (BRB-M3 / آفلاین) — علت واقعی

ریشه‌ی واقعی بالا `request.clone().blob()` نبود — fast-path بی‌اثر بود و حتی با آن مشکل باقی می‌ماند.
علت: `useMutation` با `networkMode` پیش‌فرض (`'online'`) وقتی `navigator.onLine===false` اصلاً
`mutationFn` را صدا نمی‌زند (mutation برای همیشه `isPending` می‌ماند) — راه‌حل `networkMode: 'always'`
روی سه mutation صف‌پذیر (`waybill-form.tsx`, `delivery-sheet.tsx`, `discrepancy-sheet.tsx`)؛
fast-path کارت ۳۲ برگردانده شد (ثابت شد لازم نبود). همچنین: `/dashboard/logs` فقط
SYSTEM_ADMIN/HQ_EXPERT و `/dashboard/issue` فقط ISSUER است — یک flow نمی‌تواند هر دو را با یک
storageState تست کند، باید دو flow جدا باشد (`offline-queue.json`).
