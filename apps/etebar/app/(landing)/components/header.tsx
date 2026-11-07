// هدر لندینگ — Server Component؛ فقط باز/بسته‌شدن منوی موبایل (mobile-menu.tsx) و جزیره‌ی نشست
// (session/header-session.tsx) کلاینت‌اند. دکمه‌های مهمان به‌صورت children از همین‌جا می‌گیرد تا
// config/landing.ts وارد باندل کلاینت نشود. چسبان و سرمه‌ای، هم‌رنگ هیرو. متن‌ها از config/landing.ts.
//
// `session` از `getLandingContent()` همین‌جا خوانده می‌شود، نه prop ی تازه از page.tsx — page.tsx
// مسیر مالکیتی این کارت نیست (کارت ۰۲ آن را ساخته)، و getLandingContent() فقط env می‌خواند
// (بی I/O)، پس صدازدنش یک بار دیگر در هر Server Component هزینه‌ای ندارد.
import Link from 'next/link'
import { getLandingContent, type LandingContent } from '@/config/landing'
import { CoopMark } from './coop-mark'
import { MobileMenu } from './mobile-menu'
import { CtaButton } from './primitives'
import { HeaderSession } from './session/header-session'

export function LandingHeader({
  coop,
  product,
  nav,
  soonLabel,
}: Pick<LandingContent, 'coop' | 'product' | 'nav' | 'soonLabel'>) {
  const { session } = getLandingContent()
  const loginLink = (extra: string) => (
    <Link href={nav.login.href} className={`rounded-xl text-sm font-semibold text-white transition-colors hover:bg-white/10 ${extra}`}>
      {nav.login.label}
    </Link>
  )

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[var(--lk-blue-deep)]/90 text-white backdrop-blur-md">
      <div className="container mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:h-[72px]">
        <Link href="/" className="flex min-w-0 items-center gap-3">
          <CoopMark src={coop.logo} alt={coop.logoAlt} size="sm" />
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-sm font-extrabold sm:text-base">{coop.shortName}</span>
            <span className="block truncate text-xs text-[var(--lk-blue-soft)]">{product.name}</span>
          </span>
        </Link>

        <nav aria-label={product.name} className="hidden items-center gap-6 lg:flex xl:gap-8">
          {nav.items.map((item) => (
            <a key={item.href} href={item.href} className="text-[15px] font-medium text-white/75 transition-colors hover:text-white">
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <HeaderSession
            guest={
              <>
                {loginLink('px-4 py-2')}
                <CtaButton cta={nav.join} soonLabel={soonLabel} variant="primary" size="sm" />
              </>
            }
            labels={session}
          />
        </div>

        <MobileMenu items={nav.items} openLabel={nav.menuOpen} closeLabel={nav.menuClose}>
          <HeaderSession
            guest={
              <>
                {loginLink('flex-1 bg-white/10 py-2.5 text-center')}
                <CtaButton cta={nav.join} soonLabel={soonLabel} variant="primary" size="sm" className="flex-1 py-2.5" />
              </>
            }
            labels={session}
          />
        </MobileMenu>
      </div>
    </header>
  )
}
