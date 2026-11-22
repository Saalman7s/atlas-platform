// فوتر + تماس (`#contact`) — تلفن، نشانی، ساعات، پیام‌رسان‌های ایرانی (فقط ایتا/بله/روبیکا — تایپ
// MessengerKind چیز دیگری نمی‌پذیرد)، پیوندهای سریع، خط حقوقی (شماره‌ی ثبت و شناسه‌ی ملی تعاونی).
// مقدار null ⇒ در dev «—» + نشان «پیش‌نویس» کنار همان مقدار، در production ردیف اصلاً نمی‌آید (یک «—»
// روی صفحه‌ی عمومی چیزی به بازدیدکننده نمی‌گوید). پیام‌رسان با شناسه‌ی null نمایش داده نمی‌شود — نه برچسب
// خالی و نه پیوند خراب؛ در dev فقط یک نشان «پیش‌نویس» نام‌های جامانده را می‌گوید (کارت ۲). Server Component.
import Link from 'next/link'
import { Clock, MapPin, MessageCircle, Phone } from 'lucide-react'
import { messengerUrl, showDraftMarkers, type LandingContent } from '@/config/landing'
import { CoopMark } from './coop-mark'
import { DraftBadge } from './primitives'
import { getJalaliYear } from '@atlas/persian-date'

// سال جلالی جاری (تهران) — منبع یکتا در `@atlas/persian-date`
const jalaliYear = () => getJalaliYear().toLocaleString('fa-IR', { useGrouping: false })

export function LandingFooter({ content }: { content: LandingContent }) {
  const { coop, product, contact, footer, draftLabel, emptyValue } = content
  const messengers = contact.messengers.filter((m): m is typeof m & { handle: string } => !!m.handle)
  const missingMessengers = contact.messengers.filter((m) => !m.handle).map((m) => m.label)
  const legal = [
    coop.registrationNo && `${footer.registrationLabel} ${coop.registrationNo}`,
    coop.nationalId && `${footer.nationalIdLabel} ${coop.nationalId}`,
  ].filter(Boolean)
  const rows = [
    { icon: Phone, label: contact.phoneLabel, value: contact.phone, href: contact.phoneHref },
    { icon: MapPin, label: contact.addressLabel, value: contact.address, href: null },
    { icon: Clock, label: contact.hoursLabel, value: contact.hours, href: null },
  ].filter((row) => row.value || showDraftMarkers)

  return (
    <footer id="contact" aria-labelledby="contact-title" className="scroll-mt-20 border-t border-[var(--lk-line)] bg-[var(--lk-paper-alt)]">
      <div className="container mx-auto max-w-6xl px-4 py-14 md:py-16">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-[1.2fr_1.3fr_1fr]">
          <div>
            <div className="mb-4 flex items-center gap-3">
              <CoopMark src={coop.logo} alt={coop.logoAlt} size="md" />
              <div className="leading-tight">
                <div className="flex items-center gap-2 font-extrabold leading-snug text-[var(--lk-ink)]">
                  {coop.name}
                  <DraftBadge draft={coop.draft} label={draftLabel} />
                </div>
                <div className="mt-1 text-sm text-[var(--lk-ink-muted)]">{product.name}</div>
              </div>
            </div>
            {coop.slogan && <p className="mb-3 font-bold text-[var(--lk-blue)]">{coop.slogan}</p>}
            {legal.length > 0 && <p className="text-sm leading-relaxed text-[var(--lk-ink-muted)]">{legal.join(' · ')}</p>}
          </div>

          <div>
            <h2 id="contact-title" className="mb-5 flex items-center gap-2 font-bold text-[var(--lk-ink)]">
              {contact.title}
            </h2>
            <dl className="mb-7 space-y-3.5">
              {rows.map(({ icon: Icon, label, value, href }) => (
                <div key={label} className="flex items-start gap-3">
                  <Icon className="mt-0.5 size-4 shrink-0 text-[var(--lk-blue)]" aria-hidden />
                  <dt className="sr-only">{label}</dt>
                  <dd className="text-[var(--lk-ink-muted)]">
                    <span className="me-2 text-sm">{label}:</span>
                    {value && href ? (
                      <a href={href} dir="ltr" className="font-semibold text-[var(--lk-ink)] hover:text-[var(--lk-blue)]">
                        {value}
                      </a>
                    ) : value ? (
                      <span className="leading-relaxed text-[var(--lk-ink)]">{value}</span>
                    ) : (
                      <>
                        <span className="me-2 text-[var(--lk-ink)]">{emptyValue}</span>
                        <DraftBadge draft label={draftLabel} />
                      </>
                    )}
                  </dd>
                </div>
              ))}
            </dl>

            {(messengers.length > 0 || (showDraftMarkers && missingMessengers.length > 0)) && (
              <h3 className="mb-3 flex flex-wrap items-center gap-2 text-sm font-bold text-[var(--lk-ink)]">
                {contact.messengersTitle}
                <DraftBadge draft={missingMessengers.length > 0} label={`${draftLabel}: ${missingMessengers.join('، ')}`} />
              </h3>
            )}
            {messengers.length > 0 && (
              <ul className="flex flex-wrap gap-2.5">
                {messengers.map((m) => (
                  <li key={m.kind}>
                    <a
                      href={messengerUrl[m.kind](m.handle)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 rounded-xl border border-[var(--lk-line)] bg-[var(--lk-paper)] px-3.5 py-2 text-sm font-semibold text-[var(--lk-ink)] transition-colors hover:border-[var(--lk-blue)]/40 hover:text-[var(--lk-blue)]"
                    >
                      <MessageCircle className="size-4" aria-hidden />
                      {m.label}
                      <span dir="ltr" className="font-normal text-[var(--lk-ink-muted)]">
                        @{m.handle}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <nav aria-labelledby="footer-links-title">
            <h2 id="footer-links-title" className="mb-5 font-bold text-[var(--lk-ink)]">
              {footer.linksTitle}
            </h2>
            <ul className="space-y-2.5">
              {footer.links.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="text-[var(--lk-ink-muted)] transition-colors hover:text-[var(--lk-blue)]">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-2 border-t border-[var(--lk-line)] pt-6 text-sm text-[var(--lk-ink-muted)] sm:flex-row">
          <span>
            © {jalaliYear()} {coop.name} — {footer.rights}
          </span>
          <span>{footer.poweredBy}</span>
        </div>
      </div>
    </footer>
  )
}
