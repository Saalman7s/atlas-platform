// Source: apps/onboarding-uzify/components/site-header.tsx
import Image from 'next/image';
import Link from 'next/link';
import { t } from '@/lib/i18n/server-t';

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-sm">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <Image
            src="/media/app/mini-logo.png"
            alt=""
            width={28}
            height={28}
            className="size-7 rounded-md"
          />
          <span className="text-base font-bold text-foreground">{t('landing.brand')}</span>
        </Link>
        <a
          href="#faq"
          className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          {t('landing.header.faqLink')}
        </a>
      </div>
    </header>
  );
}
