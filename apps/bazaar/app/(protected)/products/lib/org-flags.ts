// فاز ۲۷ کارت ۱۳ — خواندن کلید سازمانِ «ردیابی» (Q35=الف) از تنظیمات فروشگاه.
//
// 🔴 چرا این فایل وجود دارد: `featureTracing` روی `Organization` هست (کارت ۰۱) ولی
// `lib/store-settings.ts` و `/api/settings` مال کارت ۱۶اند و این کارت اجازهٔ دست‌زدن
// به آن‌ها را ندارد. پس این‌جا **بی‌تکیه بر تایپ** خوانده می‌شود:
//
//   - امروز (قبل از کارت ۱۶): فیلد در پاسخ نیست ⟹ `false` ⟹ بخش ردیابی و دو نشان
//     ردیابی در DOM نیستند. این دقیقاً رفتار درست است، چون Q35 می‌گوید ردیابی برای هر
//     سه نصب خاموش است.
//   - بعد از کارت ۱۶: فیلد در پاسخ می‌آید ⟹ همین تابع بی هیچ تغییری `true` می‌دهد.
//
// وقتی کارت ۱۶ `featureTracing: boolean` را به `StoreSettings` اضافه کرد، این فایل حذف
// می‌شود و جایش `settings.featureTracing` مستقیم خوانده می‌شود. تا آن‌وقت یک cast
// ناامن (`settings as { featureTracing: boolean }`) بدتر بود: اگر کارت ۱۶ نام دیگری
// انتخاب کند، cast دروغ می‌گوید و این تابع فقط `false` می‌دهد.
export function readFeatureTracing(settings: unknown): boolean {
  if (!settings || typeof settings !== 'object') return false
  return (settings as Record<string, unknown>)['featureTracing'] === true
}
