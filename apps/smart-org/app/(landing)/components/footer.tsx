// فوتر لندینگ — Server Component. ساده و تمیز.
import Link from 'next/link'

import type { LandingContent } from '@/config/landing'

export function LandingFooter({ footer }: { footer: LandingContent['footer'] }) {
  return (
    <footer
      id="contact"
      className="scroll-mt-20 border-t border-[var(--so-line)] bg-[var(--so-paper-alt)]"
    >
      <div className="container mx-auto max-w-6xl px-4 py-10 md:py-12">
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          {/* لوگو + نام */}
          <Link href="/" className="flex items-center gap-3">
            <span className="relative size-9 shrink-0 overflow-hidden rounded-xl bg-[var(--so-purple)]/10 p-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={footer.logo} alt={footer.logoAlt} width={36} height={36} className="object-contain" />
            </span>
            <div className="leading-tight">
              <div className="font-extrabold text-[var(--so-ink)]">{footer.name}</div>
              <div className="text-xs text-[var(--so-ink-muted)]">{footer.tagline}</div>
            </div>
          </Link>

          {/* پیوندهای سریع */}
          <nav aria-label="پیوندهای سریع" className="flex flex-wrap gap-4">
            {footer.links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-sm text-[var(--so-ink-muted)] transition-colors hover:text-[var(--so-purple-text)]"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="mt-8 border-t border-[var(--so-line)] pt-6">
          <p className="text-center text-xs text-[var(--so-ink-muted)]">{footer.copyright}</p>
        </div>
      </div>
    </footer>
  )
}
