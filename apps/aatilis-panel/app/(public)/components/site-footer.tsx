// Source: apps/onboarding-uzify/components/site-footer.tsx
export function SiteFooter() {
  return (
    <footer className="border-t border-border px-6 py-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 text-sm text-muted-foreground sm:flex-row">
        <span>© {new Date().getFullYear()} یوزیفای</span>
        <span>ساخت و میزبانی سایت با هوش مصنوعی</span>
      </div>
    </footer>
  );
}
