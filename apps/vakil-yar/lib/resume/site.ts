// آدرس پایه‌ی سایت — برای canonical/JSON-LD/sitemap. در production باید
// NEXT_PUBLIC_APP_URL روی دامنه‌ی نهایی تنظیم شود (هنوز از کارفرما دریافت نشده، PROJECT_CONTEXT §۷).
export function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || 'http://localhost:3009').replace(/\/$/, '')
}

export function profileUrl(slug: string): string {
  return `${getSiteUrl()}/vakil/${encodeURIComponent(slug)}`
}

// مقاله ذیل مسیر همان پروفایل — نه /blog و نه زیردامنه — تا اعتبار سئوی همان پروفایل را
// بسازد (docs/vakil-yar/features/resume-templates-and-content.md بخش ب-۳).
export function postUrl(profileSlug: string, postSlug: string): string {
  return `${getSiteUrl()}/vakil/${encodeURIComponent(profileSlug)}/${encodeURIComponent(postSlug)}`
}
