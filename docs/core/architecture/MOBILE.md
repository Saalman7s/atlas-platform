# موبایل — اندروید نیتیو (Kotlin + Compose) · iOS با PWA

> **وضعیت:** تصمیم تثبیت‌شده (۱۴۰۵/۰۶/۲۲). پیاده‌سازی **بعد از** cutover شبک (فاز `A8`) شروع
> می‌شود. تا آن زمان این سند فقط محدودیت‌هایی را تعیین می‌کند که وب **همین حالا** باید رعایت کند (§۵).

---

## ۱. نیازمندی‌های کاربر (مبنای تصمیم)

1. بهره‌وری «فریم‌ورکی» — هر اپ از صفر ساخته نشود
2. متن‌باز؛ بدون وابستگی به سرویس، اکانت، پلن یا لایسنس بیرونی برای build و اجرا
3. اندروید نیاز فعلی همهٔ اپ‌ها و tenantهاست
4. iOS با PWA (نصب از مرورگر روی صفحهٔ اصلی) — دسترسی App Store برای اپ ایرانی عملاً بسته است

---

## ۲. تصمیم و مقایسه

| معیار | **Kotlin + Jetpack Compose** ✅ | Flutter |
|---|---|---|
| لایسنس / وابستگی | Apache-2.0؛ Android SDK و Gradle بدون اکانت | BSD؛ بدون اکانت |
| دسترسی از ایران | فقط mirror Gradle/Maven (Google Maven 403 می‌دهد) | mirror Gradle **و** pub.dev (403) **و** storage SDK — سه نقطهٔ شکست |
| هدف | فقط اندروید — دقیقاً نیاز فعلی | مزیت اصلی (iOS از یک کد) این‌جا بی‌مصرف است؛ iOS = PWA |
| کارایی و حجم APK | بومی؛ کوچک‌ترین | موتور رندر اختصاصی؛ APK بزرگ‌تر |
| RTL / فارسی | پشتیبانی بومی `LayoutDirection` | خوب |
| اشتراک کد با وب TS | فقط artifact (§۵) | فقط artifact (§۵) |
| اگر روزی iOS بومی لازم شد | Kotlin Multiplatform + Compose Multiplatform — مسیر ارتقا بدون بازنویسی دامنه | آماده |

**نتیجه:** Kotlin همهٔ معیارها را پوشش می‌دهد؛ طبق دستور کاربر Flutter فقط در صورت ناکافی بودن
Kotlin بود — نیست.

> **ثبت برای شفافیت:** Expo توسط کاربر کنار گذاشته شد. خود فریم‌ورک Expo MIT است و فقط EAS
> (build ابری) پولی/اکانتی است و `eas build --local` هم دارد؛ تصمیم بر مبنای ترجیح نیتیو و
> بی‌وابستگی کامل گرفته شد.

> **صادقانه:** اندروید معادل تک‌فریم‌ورکی Next.js ندارد. «فریم‌ورک» ما **Atlas Android Kit** است
> (§۳) که یک‌بار ساخته می‌شود و هر اپ روی آن فقط feature module و flavor می‌نویسد.

---

## ۳. Atlas Android Kit — شکل هدف

مرجع معماری: [Now in Android](https://github.com/android/nowinandroid) (اپ مرجع رسمی Google —
multi-module + convention plugins).

```
mobile/android/                     ← داخل همین مونوریپو، بیرون از pnpm workspace (مثل plugins/)
├── build-logic/                    convention plugins: atlas.android.app · atlas.feature · atlas.library
├── core/
│   ├── network/                    کلاینت تولیدی از packages/api/<app>/openapi.json
│   ├── auth/                       توکن، refresh، DataStore
│   ├── designsystem/               تم Material 3 از packages/core/ui/tokens/tokens.json · RTL · فونت
│   ├── i18n/                       strings از فایل‌های messages/*.json (تبدیل در build)
│   └── jalali/                     تقویم و قالب تاریخ
├── feature/<name>/                 هم‌نام پکیج‌های packages/features/* تا حد ممکن
└── app-<atlas-app>/                productFlavors به‌ازای tenant: applicationId · نام · آیکون · رنگ · API URL
```

پشته (همه متن‌باز): Compose + Material 3 · Navigation Compose (type-safe) · Hilt · Retrofit/OkHttp +
kotlinx.serialization · DataStore · Room (در صورت نیاز آفلاین) · Coil · WorkManager.

عملیات: mirror Gradle در `settings.gradle.kts`؛ build روی runner Gitea خودمان؛ keystore هرگز در
مخزن؛ انتشار: کافه‌بازار · مایکت · APK مستقیم.

**🔴 تصمیم باز (در فاز شروع موبایل با AskUserQuestion):** push notification — FCM به Google Play
Services وابسته است؛ جایگزین‌ها: UnifiedPush/ntfy self-hosted یا سرویس ایرانی. و اینکه اولین اپ
موبایل کدام است.

---

## ۴. PWA برای iOS

پکیج `@atlas/pwa` (در کاتالوگ [`../../shaback/PACKAGES.md`](../../shaback/PACKAGES.md)): manifest به‌ازای
اپ/tenant · service worker با [Serwist](https://serwist.pages.dev) (MIT) · صفحهٔ آفلاین ·
`apple-touch-icon` و `display: standalone` · safe-area · **راهنمای نصب iOS** (Safari → Share →
Add to Home Screen) که فقط روی iOS Safari غیرنصب‌شده نشان داده می‌شود.
محدودیت ثبت‌شده: Web Push روی iOS فقط برای PWA نصب‌شده (iOS 16.4+) کار می‌کند.

---

## ۵. آنچه وب از امروز باید رعایت کند

| قاعده | چرا |
|---|---|
| هر backend یک `openapi.json` معتبر دارد ([`API_CONTRACTS.md`](./API_CONTRACTS.md)) | کلاینت Kotlin از همان تولید می‌شود |
| متن UI فقط در `messages/*.json` | تبدیل خودکار به `strings.xml` |
| دادهٔ ثابت دامنه در `contracts/*.json`، نه آرایهٔ `.ts` | Kotlin مستقیم می‌خواند |
| قاعدهٔ کسب‌وکار در `src/core` پکیج + جدولش در `README.md` پکیج | بازنویسی Kotlin دقیقاً همان رفتار را بسازد |
| رنگ‌ها فقط توکن (`bg-card`، …) — قانون ۶ `AGENT_TEMPLATE` | `tokens.json` قابل استخراج بماند |

---

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۶/۲۲
