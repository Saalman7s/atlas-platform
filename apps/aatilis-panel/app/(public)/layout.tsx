// Source: apps/onboarding-uzify/app/layout.tsx
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ThemeProvider } from '@atlas/ui';

import { SiteFooter } from './components/site-footer';
import { SiteHeader } from './components/site-header';

// Public marketing surface. This is a NESTED layout: <html>/<body> and the Vazirmatn
// font come from the panel root (app/layout.tsx). Nothing under app/(public) may
// import an auth/session provider — the public host must have no auth surface.

// Contract: PUBLIC_SITE_URL (runtime, server-side) — see
// docs/aatilis-panel/tasks/consolidation/PACK.md#shared-contract. A blank or
// unparsable value falls back to the default instead of crashing the render.
const DEFAULT_SITE_URL = 'https://uzify.ir';

function resolveSiteUrl(): string {
  const raw = process.env.PUBLIC_SITE_URL?.trim();
  if (!raw) return DEFAULT_SITE_URL;
  try {
    return new URL(raw).toString().replace(/\/$/, '');
  } catch {
    return DEFAULT_SITE_URL;
  }
}

const SITE_URL = resolveSiteUrl();
const SITE_TITLE = 'یوزیفای - ساخت سایت با هوش مصنوعی';
const SITE_DESCRIPTION =
  'ساخت و میزبانی سایت با هوش مصنوعی — وردپرس، کدنویسی اختصاصی، یا انتقال سایت فعلی شما.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    template: '%s | یوزیفای',
    default: SITE_TITLE,
  },
  description: SITE_DESCRIPTION,
  openGraph: {
    type: 'website',
    locale: 'fa_IR',
    url: SITE_URL,
    siteName: 'یوزیفای',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider storageKey="uzify-theme">
      <div className="flex min-h-full w-full flex-col">
        <SiteHeader />
        {children}
        <SiteFooter />
      </div>
    </ThemeProvider>
  );
}
