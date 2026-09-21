# صفحات خطای مشترک — `ErrorState`

> **وضعیت: ساخته و اجرا شد.** ۱۴۰۵/۰۶/۳۰ — اولین مصرف‌کننده `apps/vakil-yar`.
> مثل [`COMING_SOON.md`](./COMING_SOON.md) این هم یک سیستم یکدست است: هیچ اپی نباید
> صفحه‌ی خطای دست‌ساز خودش را بنویسد.

## ۱. چرا

پیش از این، از نُه اپ فقط دو تا صفحه‌ی خطا داشتند: `aatilis-panel` با `bg-gray-50`/
`text-blue-600` هاردکد، و `etebar` با یک `Alert`. یعنی دو نسخه‌ی دست‌ساز از یک چیز، و
هفت اپ که هر خطای Server Component را به‌صورت «A server error occurred» به‌علاوه‌ی یک
digest به کاربر نشان می‌دادند.

## ۲. چه چیزی اضافه شد

| فایل | چه |
|---|---|
| `packages/core/ui/components/common/error-state.tsx` | `ErrorState` — طرح، نشان کد خطا، عنوان، توضیح، اقدام |
| `illustrations.tsx` | دو طرح تازه: `lock` (بدون دسترسی) و `serverError` |

ساختار از `vendor/metronic/.../demo1/authentication/error-404.html` و `error-500.html`
گرفته شده، با سه انحراف عمدی:

- **طرح، SVG درون‌خطی از `illustrations.tsx` است** نه `assets/media/illustrations/19.svg`
  به‌علاوه‌ی یک `19-dark.svg` که با `dark:hidden` عوض شود — یک درخواست کمتر و یک فایل
  کمتر برای هم‌گام نگه‌داشتن، چون رنگ از توکن و `currentColor` می‌آید.
- **فیلد «Search Metronic» حذف شد** چون این پلتفرم جست‌وجوی سراسری ندارد و آن فیلد به
  هیچ‌جا نمی‌رفت.
- **`min-h-[60vh]` به‌جای `h-[95%]` بالادست** که وقتی کامپوننت بیرون پوسته‌ی داشبورد
  استفاده شود (`global-error`) و والد ارتفاع نداشته باشد، جمع می‌شود.

## ۳. چطور یک اپ وصلش می‌کند

سه فایل نازک در ریشه‌ی `app/` — الگوی کامل در `apps/vakil-yar/app/`:

| فایل | نقش |
|---|---|
| `not-found.tsx` | ۴۰۴ |
| `error.tsx` | ۵۰۰ — `digest` را به‌عنوان «کد پیگیری» نشان می‌دهد |
| `forbidden.tsx` | «دسترسی ندارید» |

## ۴. تله‌ی اصلی: چرا `forbidden()` و نه شرط روی پیام خطا

الگوی رایج `throw new Error('FORBIDDEN')` در گیت صفحه است و بعد `error.tsx` پیام را چک
کند. **این روی production کار نمی‌کند.** React پیام خطای Server Component را در
production حذف می‌کند و فقط یک digest می‌دهد، پس `error.message === 'FORBIDDEN'` هرگز
درست نمی‌شود و کاربر همان ۵۰۰ خام را می‌بیند.

راه درست `forbidden()` از `next/navigation` است (نیازمند `experimental.authInterrupts`
در `next.config.ts`): مرز جداگانه‌ی خودش را دارد و به پیام وابسته نیست.

**ولی `forbidden()` در route handler معتبر نیست.** پس دو خانواده‌ی جدا لازم است و
نباید با هم اشتباه شوند:

| لایه | چه کند |
|---|---|
| صفحه (`page.tsx`) | `requireTenantPage()` / `requireAnyCapabilityPage()` → `forbidden()` |
| route handler و سرویس | همان `throw new Error('FORBIDDEN')` و `catch` → ۴۰۳ |

## ۵. قاعده‌ی مکمل: دیوار را اول نشان نده

صفحه‌ی «دسترسی ندارید» زیبا، هنوز یک بن‌بست است. اگر منو چیزی را پیشنهاد می‌دهد که
کاربر حق ندارد، باگ در منوست نه در صفحه‌ی خطا. در `vakil-yar` قاعده‌ی نمایش **یک جا**
در `config/menu.ts` نشست؛ پیش از آن بین `sidebar-menu.tsx` و `bottom-nav.tsx` کپی شده
بود — کامنت خود `bottom-nav` می‌گفت «عیناً از خطوط ۸۸-۹۲ `sidebar-menu.tsx` کپی شود»،
و دقیقاً به همین دلیل یک قاعده‌ی تازه باید در دو جا اضافه می‌شد.
