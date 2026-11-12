// صفحه‌ی «ظاهر».
//
// Source: `~/projects/shaback/frontend/app/(protected)/account/appearance/
// {page,content}.tsx` (سه کارت: حالت نمایش، دسترس‌پذیری، پرسش‌های پرتکرار).
// upstream: vendor/metronic/metronic-tailwind-html-demos/dist/html/demo1/account/appearance.html
//
// واقعی: «حالت نمایش» (next-themes).
// «به‌زودی»: دسترس‌پذیری — شبک هم آن را فقط در `localStorage` نگه می‌داشت و
// هیچ‌جای UI به آن گوش نمی‌داد؛ ذخیره‌ی بی‌اثر بدتر از «به‌زودی» است.
// نیامد: `disable-default-brand` (برندینگ شبک) و `appearance-faq` (متن راهنمای
// محصول شبک).
import { ComingSoon } from '@atlas/ui'
import { ThemeMode } from './_components/theme-mode'

export const metadata = { title: 'ظاهر' }

export default function AccountAppearancePage() {
  return (
    <div className="grid grid-cols-1 gap-5 lg:gap-7.5">
      <ThemeMode />
      <ComingSoon
        variant="card"
        icon="eye"
        title="دسترس‌پذیری"
        description="تنظیم‌هایی که خواندن و کار کردن با سامانه را برای همه راحت‌تر می‌کند."
        bullets={[
          'اندازه‌ی قلم و تراکم جدول‌ها',
          'کاهش انیمیشن (مستقل از تنظیم سیستم)',
          'کنتراست بالا برای نمایشگرهای کم‌کیفیت',
        ]}
      />
    </div>
  )
}
