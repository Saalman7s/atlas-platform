// نوار پیش‌نمایش — مستقل از قالب، بالای هر چهار قالب یکسان نمایش داده می‌شود.
export function ProfilePreviewBanner() {
  return (
    <div className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm text-warning-foreground">
      حالت پیش‌نمایش — این رزومه هنوز منتشر نشده و برای عموم قابل مشاهده نیست.
    </div>
  )
}
