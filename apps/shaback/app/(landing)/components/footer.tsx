'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { useEitaa } from '@/providers/eitaa-provider';
import { WaveDivider } from './wave-divider';

function getFooterLinks(t: any) {
  return [
    { label: t('landing.footer.links.features'), href: '#features' },
    { label: t('landing.footer.links.pricing'), href: '#pricing' },
    { label: t('landing.footer.links.tutorials'), href: '#blog' },
    { label: t('landing.footer.links.magazine'), href: '#magazine' },
    { label: t('landing.footer.links.about'), href: '#about' },
    { label: t('landing.footer.links.contact'), href: '#contact' },
  ];
}

function getFooterSocials(t: any) {
  return [
    { name: t('landing.footer.socials.rubika'), id: 'rubika' },
    { name: t('landing.footer.socials.bale'), id: 'bale' },
    { name: t('landing.footer.socials.eitaa'), id: 'eitaa' },
    { name: t('landing.footer.socials.gap'), id: 'gap' },
  ];
}

interface LandingFooterProps {
  /** Fill color of the top wave — match the background of whichever section
   * sits directly above the footer on a given page (default matches the
   * homepage's bg-gray-50 testimonials section). */
  waveColor?: string;
}

export function LandingFooter({ waveColor = '#f9fafb' }: LandingFooterProps = {}) {
  const { t } = useTranslation();
  const { isEitaaEnvironment } = useEitaa();
  const links = getFooterLinks(t);
  const socials = getFooterSocials(t);

  // در محیط ایتا footer را ساده‌تر نمایش می‌دهیم
  if (isEitaaEnvironment) {
    return null; // یا می‌توانیم یک footer ساده‌تر نمایش دهیم
  }

  return (
    <footer
      className="bg-gray-900 text-white"
      dir="rtl"
      style={{ paddingBottom: 'var(--tg-safe-area-inset-bottom, 0)' }}
    >
      {/* Wave transition from content above */}
      <WaveDivider position="top" color={waveColor} className="relative overflow-hidden leading-none -mt-px" />

      <div className="container mx-auto px-4 max-w-6xl py-16">
        <div className="grid md:grid-cols-3 gap-12 mb-12">
          {/* Brand */}
          <div>
            <Image
              src="/landing/logo-shaback-light.png"
              alt={t('landing.footer.logoAlt')}
              width={120}
              height={32}
              className="h-8 w-auto mb-4"
            />
            <p className="text-gray-400 text-sm leading-relaxed">
              {t('landing.footer.brandDescription')}
            </p>
          </div>

          {/* Links */}
          <div>
            <h4 className="font-bold text-white mb-4">{t('landing.footer.quickLinksTitle')}</h4>
            <ul className="space-y-2">
              {links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-gray-400 text-sm hover:text-white transition-colors">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Social */}
          <div>
            <h4 className="font-bold text-white mb-4">{t('landing.footer.followUsTitle')}</h4>
            <div className="flex flex-wrap gap-3">
              {socials.map((s) => (
                <Link
                  key={s.id}
                  href="#"
                  className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 px-4 py-2 rounded-xl text-sm text-gray-300 hover:text-white transition-colors"
                >
                  <Image
                    src={`/media/brand-logos/${s.id}.svg`}
                    alt={s.name}
                    width={20}
                    height={20}
                    className="w-5 h-5"
                  />
                  {s.name}
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="border-t border-gray-800 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-gray-500 text-sm">
            {t('landing.footer.copyright', { year: new Date().getFullYear() })}
          </p>
          <div className="flex gap-6">
            <Link href="#" className="text-gray-500 text-sm hover:text-white transition-colors">
              {t('landing.footer.privacy')}
            </Link>
            <Link href="#" className="text-gray-500 text-sm hover:text-white transition-colors">
              {t('landing.footer.termsOfUse')}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
