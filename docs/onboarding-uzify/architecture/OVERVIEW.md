# Onboarding Uzify — معماری

## نقشه‌ی کلی

```
کاربر ناشناس
   │
   ▼
uzify.ir  (apps/onboarding-uzify — استاتیک/ISR، بدون auth، بدون DB)
   │  مارکتینگ → انتخاب مسیر → ثبت‌نام → brief کسب‌وکار
   │
   │  fetch مستقیم به API های موجود aatilis-panel (cross-origin)
   ▼
panel.uzify.ir  (apps/aatilis-panel — همون کدی که الان هست، فقط دامنه عوض شده)
   │  POST /api/auth/register     ← User + Subscription می‌سازد
   │  POST /api/sites             ← provisioning واقعی وردپرس روی aaPanel
   │  POST /api/ai/site/generate  ← (فاز ۲) تولید محتوا/ساختار با AI
   │
   ▼
پس از موفقیت → redirect کاربر به panel.uzify.ir/signin (یا لینک ورود یک‌بارمصرف)
   برای مدیریت مستمر (فایل‌منیجر، بک‌آپ، DB manager، دستیار AI، ...)
```

**نکته‌ی کلیدی:** `onboarding-uzify` هیچ backend/دیتابیس اختصاصی ندارد. فقط یک فرانت‌اند جلوی همان endpointهای `aatilis-panel` است.

## چرا نه `app.uzify.ir`

زیردامنه‌ی `panel.uzify.ir` انتخاب شد (نه `app.uzify.ir`) چون در آینده یک اپ اندروید مستقل Uzify خواهیم داشت؛ «اپ» در مکالمه‌ی روزمره یعنی همون اپ موبایل، و همنام‌بودن با ساب‌دامین داشبورد وب باعث ابهام در پشتیبانی/مستندات می‌شود. `panel.uzify.ir` هم دقیقاً منطبق با ماهیت واقعی محصول است (پنل هاستینگ)، هم با نام‌گذاری قبلی (`panel.aatilis.ir`) هم‌خوان.

## مسئله‌ی CORS (چون دو ساب‌دامین جدا هستند)

چون `uzify.ir` و `panel.uzify.ir` دو origin متفاوتند، هر `fetch` از onboarding به API های پنل کراس-اوریجینه. راه‌حل:

### الگوی مرجع: shaback (`~/projects/shaback`)

shaback (FastAPI backend + Next.js frontend) این مسئله رو با CORS در دو لایه حل کرده — دقیقاً همون الگویی که اینجا هم دنبال می‌کنیم:

1. **سطح backend (معادل ما: API routes خود aatilis-panel)** — `CORSMiddleware` با `allow_origins` صریح (نه `*`)، `allow_credentials=True` (چون session cookie رد و بدل می‌شه)، شامل همه‌ی دامنه‌های production + dev:
   ```python
   allowed_origins = [
       "http://localhost:3000", "http://127.0.0.1:3000",
       "https://shaback.ir", "https://www.shaback.ir", "https://api.shaback.ir",
       "https://nightly.shaback.ir", "https://api.nightly.shaback.ir",
   ]
   app.add_middleware(CORSMiddleware, allow_origins=allowed_origins,
                       allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
   ```
2. **سطح MinIO/Storage (اگر لازم شد)** — CORS روی خود bucket ست می‌شه (`minio-cors.json`/`.xml`، اعمال با `mc` یا اسکریپت AWS SigV4 دستی)، **به‌علاوه** یک لایه‌ی نگین‌ایکس جلوی MinIO که هدرهای CORS رو هم دستی اضافه می‌کنه (`Access-Control-Allow-Origin: $http_origin`) — یعنی belt-and-suspenders، چون گاهی CORS سطح bucket به‌تنهایی کافی نبوده. **onboarding-uzify فعلاً نیازی به MinIO مستقیم نداره** (آپلود فایل از سمت onboarding معنا نداره)، پس این لایه فقط اگر بعداً feature‌ای اضافه شد که نیاز به آپلود مستقیم از onboarding داشت لازم می‌شه.

### پیاده‌سازی برای aatilis-panel (Next.js API routes)

aatilis-panel به‌جای FastAPI middleware، باید در `middleware.ts` (یا per-route) هدرهای CORS رو ست کنه، فقط برای endpointهایی که onboarding واقعاً صداشون می‌زنه:

- `POST /api/auth/signup` / `/api/auth/register`
- `POST /api/sites`
- هر endpoint عمومی دیگه (مثلاً `/api/public/stats` برای گزارش‌های لندینگ، اگر ساخته شد)

الگو: allowlist صریح از origin ها (`https://uzify.ir`, و در dev `http://localhost:<port onboarding>`), `Access-Control-Allow-Credentials: true`, و پاسخ به preflight (`OPTIONS`). **هرگز `Access-Control-Allow-Origin: *`** چون credentials رد و بدل می‌شه (مرورگر با `*` + `credentials` رو رد می‌کنه هم، پس به‌هرحال باید صریح باشه).

> **افزودن endpoint جدید = افزودن به allowlist.** آرایه‌ی `CORS_API_ROUTES` در `apps/aatilis-panel/middleware.ts` عمداً صریح است. هر endpoint جدیدی که onboarding صدا می‌زند (waitlist، وضعیت جاب AI، …) باید هم به این آرایه و هم به `matcher` اضافه شود، وگرنه preflight بی‌صدا fail می‌شود.

## Session Handoff

چون cookie های NextAuth به یک domain خاص (`panel.uzify.ir`) گره خورده‌اند، امکان نداره سشن مستقیم توی `uzify.ir` ست بشه. بعد از signup موفق در onboarding:

- ساده‌ترین حالت: صرفاً redirect به `https://panel.uzify.ir/signin?email=...` — کاربر یک‌بار دیگه پسورد وارد می‌کنه (UX قابل قبول برای MVP).
- حالت بهتر (فاز بعد): یک token یک‌بارمصرف کوتاه‌عمر از aatilis-panel بگیریم (مثلاً `POST /api/auth/onboarding-handoff` که یک signed token برمی‌گردونه)، و onboarding به `https://panel.uzify.ir/api/auth/handoff?token=...` ریدایرکت کنه که سمت پنل session رو مستقیم می‌سازه. این باید به‌عنوان یک تسک جدا پیاده بشه، نه در MVP اول.

### چرا onboarding خودش `POST /api/sites` را صدا نمی‌زند (کشف UZ-04)

`POST /api/sites` هم به session نیاز دارد (`resolveAuthContext`) و هم به `Subscription` فعال. onboarding نمی‌تواند session بسازد، چون callback خود NextAuth (`/api/auth/callback/credentials`) عمداً در allowlist CORS **نیست** و نباید هم باشد — باز کردنش یعنی تبدیل کردن قیف مارکتینگ به یک surface احراز هویت.

پس تقسیم کار در MVP این است:

| قدم | کجا اجرا می‌شود |
|-----|-----------------|
| ثبت‌نام | onboarding → `POST /api/auth/register` (عمومی، بدون session) |
| نگهداری brief | query string امضا‌نشده و کوتاه (`intent`) در URL ریدایرکت |
| ساخت سایت | **در پنل**، بعد از لاگین، با resume خودکار wizard |

### `register` نه `signup` — دلیل

`/api/auth/signup` فقط `User` می‌سازد و ایمیل تایید می‌فرستد. `/api/auth/register` علاوه بر `User`، یک `Subscription` پلن `BASIC` با ۳۰ روز اعتبار هم می‌سازد. بدون آن `Subscription`، اولین `POST /api/sites` با ۴۰۳ «ابتدا یک پلن خریداری کنید» رد می‌شود. **قیف onboarding باید `register` را صدا بزند.**

## لایه‌ی AI کجا زندگی می‌کند

**تصمیم: اجرای AI فقط در `aatilis-panel`؛ `onboarding-uzify` فقط brief جمع می‌کند و وضعیت را نمایش می‌دهد.**

چرا:

- اجرای AI به چیزهایی نیاز دارد که onboarding عمداً ندارد: دیتابیس (state جاب، تاریخچه‌ی گفتگو)، session (مالکیت سایت)، SSH/WP-CLI، کلاینت aaPanel.
- کلید API مدل هرگز نباید به یک اپ static/عمومی برسد.
- سایت بعد از ساخت، مدیریتش در پنل است؛ دستیاری که فقط در onboarding باشد بعد از اولین ورود بی‌فایده می‌شود.

| قابلیت | onboarding-uzify | aatilis-panel |
|--------|------------------|---------------|
| جمع‌آوری brief (نوع کسب‌وکار، لحن، صفحات) | ✅ فرم | — |
| پیش‌نمایش «طرح پیشنهادی» قبل از ثبت‌نام | ✅ فقط نمایش خروجی | ✅ تولید |
| تولید محتوا/ساختار و نشاندن روی وردپرس | ❌ | ✅ |
| ویرایش با AI بعد از ساخت | ❌ | ✅ |
| دستیار AI هر سایت | ❌ | ✅ (`dashboard/sites/[id]` تب دستیار) |

**استثنا (فاز ۲، اختیاری):** یک «پیش‌نمایش رایگان» قبل از ثبت‌نام، به‌صورت `POST /api/ai/preview` عمومی روی پنل با rate limit شدید بر اساس IP و بدون هیچ عمل جانبی (فقط متن برمی‌گرداند، چیزی نمی‌سازد). ارزش تبدیل بالایی دارد ولی سطح سوءاستفاده هم دارد — پس فقط بعد از اینکه مسیر اصلی کار کرد.

### جداسازی از پنل پایه (white-label)

طبق [`PRODUCT_STRATEGY.md`](../../aatilis-panel/PRODUCT_STRATEGY.md)، سایت‌ساز AI مختص Uzify است و نباید با فروش white-label پنل منتقل شود. ولی کد آن هم نباید در `onboarding-uzify` تکراری شود.

**تصمیم:** کل منطق AI در پکیج `packages/aatilis/ai-site` می‌نشیند و پنل آن را پشت feature flag `AATILIS_AI_SITE_ENABLED` mount می‌کند. حذف Uzify از یک نسخه‌ی white-label = خاموش کردن یک flag و حذف یک پکیج، نه جراحی داخل اپ.

## مکانیزم اعمال تغییرات روی وردپرس

**تصمیم: WP-CLI روی SSH — نه WP REST API.**

| گزینه | چرا رد/انتخاب شد |
|-------|------------------|
| **WP-CLI روی SSH** ✅ | زیرساختش از قبل هست و تست‌شده (`lib/ssh-client.ts`، همان مسیری که file-manager و backup با آن کار می‌کنند)؛ نیازی به application password برای هر سایت ندارد؛ به سایتی که هنوز DNS/SSL ندارد هم دسترسی دارد. |
| WP REST API | نیاز به راه‌اندازی credential برای هر سایت، وابسته به قابل‌دسترس بودن عمومی سایت، و برای عملیات ساختاری (نصب قالب، منو، option) ناقص است. |

### قانون امنیتی: مدل هرگز شل تولید نمی‌کند

خروجی مدل یک **سند JSON با schema مشخص** است (صفحات، عنوان‌ها، بلوک‌های محتوا، منو، تنظیمات)، نه دستور. کد سرور آن JSON را با Zod اعتبارسنجی می‌کند و بعد به مجموعه‌ی محدودی از دستورهای WP-CLI ترجمه می‌کند:

```
wp post create | wp post update | wp option update | wp menu … |
wp theme install/activate | wp plugin install/activate | wp media import
```

هر آرگومان با شل‌اسکیپ پاس می‌شود. هیچ رشته‌ای از خروجی مدل مستقیماً وارد `executeSSHCommand` نمی‌شود. این لایه در `packages/aatilis/wp-cli` جمع می‌شود تا هر جای دیگری هم که بعداً به WP-CLI نیاز داشت از همان allowlist استفاده کند.

### قالب: تولید نمی‌شود، انتخاب می‌شود

AI قالب نمی‌سازد. یک مجموعه‌ی کوچک (۳ تا ۵) قالب بلاک فارسی‌پسند و RTL از قبل انتخاب و تست می‌شود؛ AI فقط یکی را بر اساس نوع کسب‌وکار انتخاب می‌کند و محتوا/پترن‌ها را داخلش می‌نشاند. دلیل: تولید قالب از صفر با LLM قابل اتکا نیست و خروجی‌اش قابل پشتیبانی نیست. نصب/فعال‌سازی از طریق `AaPanelClient` (متدهای `WpTheme`/`WpPlugin` از قبل موجود است).

## تامین‌کننده‌ی مدل

سرور production در ایران است و دسترسی مستقیم به Anthropic/OpenAI ندارد. الگوی موجود مونوریپو (`packages/ai-print/ai-providers`) همین را حل کرده: چند provider پشت یک interface + `AiFallbackService`، با `GapGptProvider` به‌عنوان مسیر داخلی OpenAI-compatible.

**تصمیم:** همان الگو، ولی برای متن نه تصویر. `packages/ai-print/ai-providers` مستقیماً قابل استفاده نیست (interface آن `processImage` است و به `@aipp/core` وابسته). پس یک ماژول متنی جدا در `packages/aatilis/ai-site` با همان شکل interface نوشته می‌شود:

- یک interface (`generate(messages, tools?) → structured JSON`)
- provider اول: gateway داخلی OpenAI-compatible (base URL از env)
- fallback و انتخاب مدل از env، بدون هاردکد
- کلیدها فقط سمت سرور پنل

اگر بعداً معلوم شد بخش قابل‌توجهی بین این و ai-print مشترک است، آن‌وقت به `packages/core/ai` منتقل می‌شود — نه زودتر، چون الان دو دامنه‌ی متفاوت (متن/تصویر) با نیازهای متفاوتند.

## دستیار AI هر سایت

- **محل:** تب «دستیار» در `dashboard/sites/[id]` در پنل.
- **State:** مدل‌های `AiConversation` / `AiMessage` در schema پنل، scope شده به `siteId` (و از طریق آن به `userId`).
- **دسترسی ابزارها:** همان allowlist WP-CLI بالا، به‌علاوه‌ی خواندنی‌ها (وضعیت سایت، لاگ خطا، لیست پلاگین).
- **قانون تایید:** هر عمل نویسنده (تغییر محتوا، نصب پلاگین) قبل از اجرا به کاربر نشان داده و تایید گرفته می‌شود. عملیات پرخطر (حذف، تغییر قالب فعال) قبل از اجرا یک backup خودکار می‌گیرند — سرویس backup واقعی از قبل هست و لازم نیست چیزی از نو ساخته شود.

## مسیر ۲ — کدنویسی اختصاصی (جهت‌گیری، نه اسپک کامل)

این قابلیت الان در پنل وجود ندارد. جهت‌گیری، هم‌راستا با «هاستینگ پروژه‌های Docker عمومی زیر چتر Uzify» در [`PRODUCT_STRATEGY.md`](../../aatilis-panel/PRODUCT_STRATEGY.md):

- هر پروژه = یک container روی همان هاست، bind شده به `127.0.0.1:<پورت آزاد>`.
- aaPanel همچنان لایه‌ی reverse proxy و SSL می‌ماند — دقیقاً همان مکانیزمی که در UZ-01 برای `panel.uzify.ir` استفاده و اثبات شد (`site?action=AddSite` با `project_type=proxy` سپس `CreateProxy` با `type=1`). یعنی برای این مسیر لازم نیست لایه‌ی proxy جدیدی اختراع شود.
- منبع کد: مخزن Git (self-hosted) یا آپلود آرشیو. build داخل container، نه روی هاست.
- مرز ریسک: این مسیر multi-tenant اجرای کد دلخواه است. تا وقتی isolation (کاربر غیر-root، سقف CPU/RAM، شبکه‌ی محدود، quota دیسک) مشخص و تست نشده، عمومی نمی‌شود.

**MVP فقط UI + فرم لید دارد.** PoC معماری (UZ-24) قبل از هر وعده‌ای به مشتری لازم است.

## مسیر ۳ — Migration (جهت‌گیری)

بازاستفاده‌ی حداکثری از چیزی که هست:

1. کاربر آدرس سایت فعلی را می‌دهد → تشخیص خودکار (وردپرس؟ نسخه؟ حجم تقریبی؟).
2. سایت مقصد خالی روی aaPanel provision می‌شود (همان مسیر مسیر ۱).
3. import فایل + دیتابیس از طریق همان ابزارهای `services/backup-service.ts` (tar/mysqldump/SFTP) در جهت معکوس.
4. مرحله‌ی آخر DNS cutover است و **دستی/راهنمایی‌شده** می‌ماند — چون دامنه دست کاربر است و خودکارسازی‌اش ریسک قطعی سایت زنده دارد.

## UI/UX — تصمیم‌ها

- **توکن‌ها از `@atlas/ui`، کامپوننت‌ها بومی.** رنگ/فونت/فاصله/دارک‌مود از design system مشترک؛ ولی hero/pricing/wizard کامپوننت‌های خودِ این اپ‌اند، نه کپی از داشبورد Metronic. داشبورد برای چگالی اطلاعات طراحی شده، صفحه‌ی فروش برای تبدیل.
- **Mobile-first واقعی.** هر صفحه اول در ۳۷۵px طراحی و تست می‌شود. wizard در موبایل = یک سوال در هر گام، تمام‌صفحه، با نوار پیشرفت چسبیده به بالا و دکمه‌ی اصلی چسبیده به پایین.
- **کم‌ترین تصمیم ممکن در هر گام.** wizard حداکثر ۴ گام: مسیر → brief کسب‌وکار → نام زیردامنه → حساب کاربری. هر چیز دیگری بعد از ورود به پنل.
- **مسیرهای غیرفعال صادقانه علامت‌گذاری می‌شوند.** badge «به‌زودی» + فرم لید. هیچ مسیر مرده‌ای که کاربر داخلش گیر کند.
- **RTL از پایه.** نه به‌عنوان لایه‌ی اصلاحی روی طرح LTR.

## تصمیم‌های فنی خلاصه

| تصمیم | چرا |
|-------|-----|
| بدون DB/Prisma schema اختصاصی | جلوگیری از دوباره‌کاری و ناهمگونی داده؛ aatilis-panel تنها منبع حقیقت |
| CORS با allowlist صریح، نه `*` | چون `credentials: true` لازمه (session cookie) |
| Handoff فاز اول = redirect ساده به `/signin` | سریع‌ترین راه برای MVP؛ token-based handoff بعداً |
| ساب‌دامین `panel.` نه `app.` | تداخل نام‌گذاری با اپ اندروید آینده |
| قیف onboarding از `register` استفاده می‌کند نه `signup` | فقط `register` اشتراک `BASIC` می‌سازد؛ بدونش `POST /api/sites` با ۴۰۳ رد می‌شود |
| ساخت سایت در پنل انجام می‌شود نه onboarding | onboarding نمی‌تواند session بسازد و نباید بتواند |
| اجرای AI فقط در پنل | کلید API، دیتابیس، SSH و مالکیت سایت همه آنجاست |
| کد AI در `packages/aatilis/ai-site` پشت feature flag | جداسازی Uzify از پنل پایه‌ی white-label، بدون کپی کد |
| WP-CLI روی SSH، نه WP REST API | زیرساخت SSH از قبل تست‌شده؛ REST برای عملیات ساختاری ناقص است |
| خروجی مدل = JSON با schema، نه دستور شل | مدل هرگز نباید بتواند دستور اجرا کند |
| قالب انتخاب می‌شود، تولید نمی‌شود | تولید قالب با LLM قابل اتکا و قابل پشتیبانی نیست |
| provider مدل پشت interface + fallback | سرور در ایران است؛ الگوی اثبات‌شده در `packages/ai-print/ai-providers` |
| مسیر کدنویسی اختصاصی = container + همان proxy aaPanel | مکانیزم proxy در UZ-01 اثبات شد؛ لازم نیست از نو ساخته شود |
| DNS cutover در migration دستی می‌ماند | خودکارسازی‌اش ریسک قطعی سایت زنده‌ی مشتری دارد |
