// Source: apps/onboarding-uzify/components/site-footer.tsx
import { t } from '@/lib/i18n/server-t';
export function SiteFooter() {
  return (
    <footer className="border-t border-border px-6 py-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 text-sm text-muted-foreground sm:flex-row">
        <span>© {new Date().getFullYear()}{/* leading space inside the template keeps the text-node split identical to the old markup */}{` ${t('landing.brand')}`}</span>
        <span>{t('landing.footer.tagline')}</span>
      </div>
    </footer>
  );
}
