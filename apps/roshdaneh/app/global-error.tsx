'use client'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang="fa" dir="rtl">
      <body className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-2xl font-bold">خطای جدی</h1>
        <p className="text-sm text-muted-foreground max-w-md">
          بخشی از سامانه با مشکل مواجه شد. صفحه را تازه‌سازی کنید.
        </p>
        <button
          onClick={() => reset()}
          className="rounded-md bg-primary px-4 py-2 text-primary-foreground"
        >
          تازه‌سازی
        </button>
        {process.env.NODE_ENV !== 'production' ? (
          <pre className="mt-4 max-w-xl overflow-auto text-xs text-muted-foreground">{error.message}</pre>
        ) : null}
      </body>
    </html>
  )
}
