app: etebar
owner role: impl-tester
dev url/port: http://localhost:3002
updated: ۱۴۰۵/۰۸/۲۰ (ETB-M20 ری‌تست، sha 06091276)

# دفترچهٔ تست مرورگری — etebar

هر نکته حداکثر دو سطر، تاریخ‌دار، تازه‌ترین بالای همان بخش. لاگ خام اینجا کپی نشود.
وقتی این فایل از ۸KB رد شد، قدیمی‌ترین بخش را عیناً به `BROWSER_NOTES-archive.md`
منتقل کن و یک سطر اشاره‌گر جایش بگذار.

## ورود در dev

- (آرشیو شد — `BROWSER_NOTES-archive.md`)

## selector های پایدار

- ۱۴۰۵/۰۸/۱۶: دکمه‌های «ادامه»/«ورود به سامانه» در `/login` با `text=` مبهم‌اند (heading هم‌نام هست) — کلیک `text=...` بی‌خطا موفق می‌شود ولی چیزی submit نمی‌کند؛ `button:has-text("...")` درست کار کرد.

## داده‌ی seed

- ۱۴۰۵/۰۸/۱۶: DB دv اتبار تقریباً خالی بود (۰ Personnel، فقط User سوپرادمین 09154290363). پرسنل تست با کد ملی معتبر چک‌سام 1234567891 و موبایل 09120000019 از `/dashboard/personnel/create` به‌صورت دستی ساخته و از `/register/personnel/step-1` ثبت‌نام کامل شد (OTP از جدول `OTP` در postgres خوانده شد، نه SMS واقعی).
- ۱۴۰۵/۰۸/۱۶: `ETEBAR_KYC_PROVIDER=mock` در env کانتینر atlas-etebar-dev. کدهای ملی سناریودار mock: جدول §۴.۶ `docs/etebar/features/IDENTITY_VERIFICATION.md` (مثلاً `0010000054`→SERVICE_UNAVAILABLE).

## تله‌ها

- ۱۴۰۵/۰۸/۲۰ (ETB-M20): `balance-sheet-growth-card.tsx` با `'use client'` از `@/lib/finance/balance-sheet-growth` (که `@/lib/db` را import می‌کند) helper می‌گیرد — این باعث می‌شود next بسته‌ی prisma/pg را در bundle مرورگر بگنجاند و `/dashboard/overview` همیشه ۵۰۰ بدهد (module not found: dns/fs/net/tls).
- ۱۴۰۵/۰۸/۲۰ (ETB-M21 کارت ۱): گیت flow-check باز هم روی پورت ۳۰۰۲ exit ۳ می‌داد (parse docker-proxy)؛ `git merge-base --is-ancestor` + مطابقت mtime فایل کامپوننت در کانتینر جایگزین شد. MCP مرورگر نبود؛ اسکریپت playwright یک‌بارمصرف در `/tmp` با `executablePath` روی `chromium-1243/chrome-linux64/chrome` (نه `chrome-linux`) کار کرد.
- ۱۴۰۵/۰۸/۲۰ (ETB-M19 verify ادامه): MCP مرورگر بازهم موجود نبود — اسکریپت playwright یک‌بارمصرف با `chromium.launch({executablePath})` روی `/home/saeed/.cache/ms-playwright/chromium-1243/...`, چون نسخه‌ی نصب‌شده‌ی پکیج playwright (۱.۴۹، در `services/kalapix-worker/node_modules`) با باینری دانلودشده (۱۲۴۳) مطابق نبود.
- ۱۴۰۵/۰۸/۲۰: `JalaliDatePicker` (`react-multi-date-picker`) — کلیک روی span سال در هدر (`.rmdp-header-values span` دومی) گرید سال باز می‌کند؛ هر کلیک فلش چپ ۱۲ سال می‌پرد؛ بعد از کلیک سال، نما به‌جای روز‌انتخاب برمی‌گردد (ماه ثابت می‌ماند) — برای تغییر ماه باید جدا روی span اول (ماه) کلیک کرد.
- ۱۴۰۵/۰۸/۱۹ (ETB-M19 verify): MCP مرورگر در این سشن اصلاً موجود نبود — اندازه‌گیری کنتراست با اسکریپت playwright یک‌بارمصرف بیرون از repo (`/tmp/etb-m19-verify`, نه flow-check چون آن ابزار step `evaluate` ندارد). رنگ‌ها را Chromium به‌صورت `lab()` برمی‌گرداند نه `rgb()` — برای نسبت کنتراست باید رنگ را روی canvas ۱×۱ رسم و پیکسل sRGB خواند.
- ۱۴۰۵/۰۸/۱۹ (ETB-M19 verify): تغییر تم با `localStorage.setItem('etebar-theme', ...)` بعد از لود صفحه اثر ندارد (next-themes فقط موقع mount می‌خواند) — باید با `context.addInitScript` قبل از `goto` ست شود. کلید storage: `etebar-theme`.
- (۶ نکته‌ی قدیمی‌تر ۰۸/۱۶–۰۸/۱۹ آرشیو شد — `BROWSER_NOTES-archive.md`)

## هشدار نادرست

- ۱۴۰۵/۰۸/۲۰ (ETB-M20 ری‌تست): `setViewportSize` به ۳۹۰ بعد از لود روی ۱۲۸۰ باعث overflow افقی (scrollWidth≈۹۶۹) می‌شود چون ApexChart عرض اولیه را نگه می‌دارد — با `navigate` تازه در همان عرض، overflow نبود. برای تست ریسپانسیو باید هر breakpoint را با reload تازه چک کرد نه resize زنده.
- (آرشیو شد — `BROWSER_NOTES-archive.md`)

## فایل‌های flows

- `docs/etebar/testing/flows/wave-21.json` — متن بخش `election-candidates` در لندینگ (flow-check بدون gate، MCP مرورگر نبود).
- `docs/etebar/testing/flows/wave-m16.json` — گیت احراز (identity-gate-personnel-no-loop, admin-not-gated).

## سابقه‌ی موج‌ها

- ۱۴۰۵/۰۸/۲۰ موج ۲۰ (ETB-M20، sha 103d1db1 اول FAILED به‌خاطر ۵۰۰ روی `/dashboard/overview`؛ ری‌تست بعد از fix با sha 06091276 OK): کارت/نمودار (۱۲ bar، واحد میلیارد ریال)، درصدها ۱۷٪/۲۱٪/۳۴.۴٪ با آیکون trending-down و رنگ text-destructive (کاهشی، درست)، RTL، روشن ۱۲۸۰ و تاریک ۳۹۰ بی‌overflow/بی‌خطای console سبز؛ API بدون کوکی ۴۰۱، با فیکسچر پرسنل غیرادمین ۴۰۳.
- ۱۴۰۵/۰۸/۲۰ موج ۲۱ کارت ۱ (ETB-M21، sha 9d293c42، بخش نامزدهای انتخابات لندینگ): هر سه مورد سبز در ۳۹۰ و ۱۲۸۰ — بخش بعد از hero، عنوان/مقدمه/۱۵ نام هیئت‌مدیره+۲ بازرس به ترتیب درست، شماره‌ها فارسی، بدون overflow افقی، بدون خطای console. لندینگ به تم تاریک/روشن وابسته نیست (کد `layout.tsx` صریح گفته)، تم تاریک تست نشد چون موضوعیت ندارد.
- ۱۴۰۵/۰۸/۱۹ موج ۱۹ (ETB-M19، چک‌باکس border-muted-foreground): گیت ابزار بازهم exit 3 (همان محدودیت docker-proxy)، `git merge-base --is-ancestor 3b635ca8 HEAD` روی checkout مشترک OK. سناریو ۱ (step-1) سبز کامل. سناریو ۲ (buy dialog) نرسید — پرسنل تست پروفایل ناقص دارد (تصویر شناسنامه/کارت ملی الزامی، fixture موجود ندارد) و `/dashboard/my-shares` به `complete-profile` ریدایرکت شد که چک‌باکس ندارد؛ هیچ ShareOffering/Share در DB نبود. سناریو ۳ (جدول ادمین) نرسید — جدول‌های credits و expenses در dev خالی‌اند (۰ ردیف)، header checkbox اصلاً render نمی‌شود وقتی صفر ردیف است.

- ۱۴۰۵/۰۸/۲۰ (ETB-M19 verify، sha 400e6951، signup-storage دو-storage-ای): سناریو A (مسیر معمولی تا /dashboard)، B (بازسازی تب روی step-2 — صفحه‌ی تازه در همان context، sessionStorage جدا ولی localStorage مشترک — بدون پرش به /login، تا /dashboard کامل شد)، C (کلید `etebar-personnel-signup` در localStorage بعد از موفقیت null) هر سه سبز. فیکسچر پرسنل تازه (۱۰۰۰۰۰۰۰۲۸/۰۹۱۲۰۰۰۰۰۳۲ و ۱۰۰۰۰۰۰۰۳۶/۰۹۱۲۰۰۰۰۰۳۳) بعد از تست با Personnel+User+Notification+OTP پاک شد — DB به حالت قبل (۲ پرسنل) برگشت.
<!-- یک سطر به ازای هر موج: تاریخ، موج، ok/failed، sha -->
- (موج ۱۶–۱۷ و هشدار کاذب ETB-M16 آرشیو شد — `BROWSER_NOTES-archive.md`)
