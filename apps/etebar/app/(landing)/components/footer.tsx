// فوتر + تماس (`#contact`) — تلفن، نشانی، ساعات، پیام‌رسان‌های ایرانی (فقط ایتا/بله/روبیکا — تایپ
// MessengerKind چیز دیگری نمی‌پذیرد)، پیوندهای سریع. مقدار null ⇒ «—» و شناسه‌ی پیام‌رسان null ⇒ نشان
// غیرپیوندی (پیوند خراب ساخته نمی‌شود). Server Component.
import Link from 'next/link'
import { Clock, MapPin, MessageCircle, Phone } from 'lucide-react'
import { messengerUrl, type LandingContent } from '@/config/landing'
import { CoopMark } from './coop-mark'
import { DraftBadge } from './primitives'

// سال جلالی بی وابستگی: ICU کامل Node تقویم persian را دارد
const jalaliYear = () => new Intl.DateTimeFormat('fa-IR-u-ca-persian', { year: 'numeric' }).format(new Date())

export function LandingFooter({ content }: { content: LandingContent }) {
  const { coop, product, contact, footer, draftLabel, emptyValue } = content
  const rows = [
    { icon: Phone, label: contact.phoneLabel, value: contact.phone, href: contact.phone ? `tel:${contact.phone.replace(/[^\d+]/g, '')}` : null },
    { icon: MapPin, label: contact.addressLabel, value: contact.address, href: null },
    { icon: Clock, label: contact.hoursLabel, value: contact.hours, href: null },
  ]

  return (
    <footer id="contact" aria-labelledby="contact-title" className="scroll-mt-20 border-t border-[var(--lk-line)] bg-[var(--lk-paper-alt)]">
      <div className="container mx-auto max-w-6xl px-4 py-14 md:py-16">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-[1.2fr_1.3fr_1fr]">
          <div>
            <div className="mb-4 flex items-center gap-3">
              <CoopMark src={coop.logo} alt={coop.logoAlt} size="md" />
              <div className="leading-tight">
                <div className="flex items-center gap-2 font-extrabold text-[var(--lk-ink)]">
                  {coop.name}
                  <DraftBadge draft={coop.draft} label={draftLabel} />
                </div>
                <div className="text-sm text-[var(--lk-ink-muted)]">{product.name}</div>
              </div>
            </div>
          </div>

          <div>
            <h2 id="contact-title" className="mb-5 flex items-center gap-2 font-bold text-[var(--lk-ink)]">
              {contact.title}
              <DraftBadge draft={contact.draft} label={draftLabel} />
            </h2>
            <dl className="mb-7 space-y-3.5">
              {rows.map(({ icon: Icon, label, value, href }) => (
                <div key={label} className="flex items-start gap-3">
                  <Icon className="mt-0.5 size-4 shrink-0 text-[var(--lk-blue)]" aria-hidden />
                  <dt className="sr-only">{label}</dt>
                  <dd className="text-[var(--lk-ink-muted)]">
                    {value && href ? (
                      <a href={href} dir="ltr" className="font-semibold text-[var(--lk-ink)] hover:text-[var(--lk-blue)]">
                        {value}
                      </a>
                    ) : (
                      <>
                        <span className="me-2 text-sm">{label}:</span>
                        <span className="text-[var(--lk-ink)]">{value ?? emptyValue}</span>
                      </>
                    )}
                  </dd>
                </div>
              ))}
            </dl>

            <h3 className="mb-3 text-sm font-bold text-[var(--lk-ink)]">{contact.messengersTitle}</h3>
            <ul className="flex flex-wrap gap-2.5">
              {contact.messengers.map((m) => {
                const chip = 'flex items-center gap-2 rounded-xl border border-[var(--lk-line)] bg-[var(--lk-paper)] px-3.5 py-2 text-sm'
                return (
                  <li key={m.kind}>
                    {m.handle ? (
                      <a
                        href={messengerUrl[m.kind](m.handle)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${chip} font-semibold text-[var(--lk-ink)] transition-colors hover:border-[var(--lk-blue)]/40 hover:text-[var(--lk-blue)]`}
                      >
                        <MessageCircle className="size-4" aria-hidden />
                        {m.label}
                      </a>
                    ) : (
                      // شناسه هنوز داده نشده — آیکون عمومی پیام‌رسان + نام واقعی، بی پیوند
                      <span className={`${chip} text-[var(--lk-ink-muted)]`}>
                        <MessageCircle className="size-4" aria-hidden />
                        {m.label}
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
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
