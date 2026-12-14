import { redirect } from 'next/navigation'

// صفحهٔ قدیمی باشگاه‌ها با مدل‌های قبلی کار می‌کرد و دادهٔ جدید را نشان نمی‌داد.
// برای جلوگیری از دو بخش موازی، همهٔ ورودی‌ها به بخش جدید هدایت می‌شوند.
export default function LegacyClubsPage() {
  redirect('/dashboard/clubs')
}
