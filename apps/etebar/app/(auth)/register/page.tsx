import { redirect } from 'next/navigation'

// ثبت‌نام عمومی غیرفعال شد — ورود همیشه از /login شروع می‌شود (شماره موبایل
// وارد می‌شود، اگر پیدا نشد بین «پرسنل»/«فروشگاه» انتخاب می‌شود). فرم قبلی
// این صفحه یک باگ امنیتی داشت: بدون تطبیق با لیست پرسنل imported، یک رکورد
// Personnel دلخواه با employmentType/personnelCode آزاد می‌ساخت و role کاربر
// را هم تنظیم نمی‌کرد (پیش‌فرض OPERATOR). جزئیات و تسک ساخت فلوی واقعی
// ثبت‌نام فروشگاه در docs/etebar/ROADMAP.md.
export default function RegisterPage() {
  redirect('/login')
}
