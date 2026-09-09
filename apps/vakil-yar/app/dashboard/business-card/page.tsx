import { requireAuth } from '@/lib/current-user'
import { ComingSoon, Card, CardContent, PageShell } from '@atlas/ui'

export const metadata = { title: 'کارت ویزیت الکترونیک' }

export default async function BusinessCardPage() {
  await requireAuth()
  return (
    <PageShell
      title="کارت ویزیت الکترونیک"
      description="کارت دیجیتال با QR، قابل ارسال در پیام‌رسان‌ها و افزودن به مخاطبین موبایل"
      comingSoon
      expectedSprint="۲"
    >
      <ComingSoon
        variant="overlay"
        title="کارت ویزیت الکترونیک"
        expectedSprint="۲"
        icon="address-book"
        description="یک کارت دیجیتال که با QR یا لینک به اشتراک گذاشته می‌شود و مستقیم به صفحه‌ی رزومه‌ی سئوشده‌ی شما وصل است."
        bullets={[
          'ساخته‌شدن خودکار از اطلاعات پروفایل رزومه',
          'کد QR قابل چاپ روی کارت کاغذی و سربرگ',
          'افزودن مستقیم به مخاطبین موبایل (vCard)',
          'اشتراک‌گذاری در واتساپ، تلگرام و ایتا',
        ]}
      >
        <Card className="mx-auto max-w-md">
          <CardContent className="space-y-4 p-6">
            <div className="flex items-center gap-4">
              <div className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-xl font-bold text-primary">س</div>
              <div>
                <p className="text-base font-semibold">سیدمحمد حسینی</p>
                <p className="text-sm text-muted-foreground">وکیل پایه یک دادگستری</p>
                <p className="text-xs text-muted-foreground">تخصص: حقوقی و ملکی · مشهد</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs text-muted-foreground">
              <span>۰۹۱۵۱۱۱۲۲۳۳</span>
              <span>۰۵۱-۳۷۶۰۰۰۰۰</span>
              <span className="col-span-2">مشهد، بلوار سجاد، ساختمان وکلا، طبقه ۳</span>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-dashed border-input p-4">
              <span className="text-xs text-muted-foreground">اسکن برای مشاهده‌ی رزومه</span>
              <div className="size-16 rounded bg-foreground/80" />
            </div>
          </CardContent>
        </Card>
      </ComingSoon>
    </PageShell>
  )
}
