import { Button } from '@atlas/ui';

export default function HomePage() {
  return (
    <main className="flex min-h-full flex-col items-center justify-center gap-6 px-6 py-24 text-center">
      <span className="text-sm font-medium text-primary">یوزیفای</span>
      <h1 className="max-w-2xl text-3xl font-bold text-foreground sm:text-5xl">
        ساخت و میزبانی سایت با هوش مصنوعی
      </h1>
      <p className="max-w-xl text-base text-muted-foreground sm:text-lg">
        به‌زودی: بگویید کسب‌وکارتان چیست، سایتتان را با کمک هوش مصنوعی بسازید —
        روی وردپرس، با کدنویسی اختصاصی، یا با انتقال سایت فعلی‌تان.
      </p>
      <Button size="lg" disabled>
        شروع کنید (به‌زودی)
      </Button>
    </main>
  );
}
