// Source: vendor/metronic/metronic-tailwind-react-starter-kit/components/screen-loader.tsx
'use client';

export function ScreenLoader() {
  return (
    <div className="flex flex-col items-center gap-2 justify-center fixed inset-0 z-50">
      <div className="size-8 animate-spin rounded-full border-4 border-border border-t-primary" />
      <div className="text-muted-foreground font-medium text-sm">در حال بارگذاری...</div>
    </div>
  );
}
