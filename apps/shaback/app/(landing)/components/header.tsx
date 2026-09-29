'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEitaa } from '@/providers/eitaa-provider';
import { useState, useEffect } from 'react';
import { Menu, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

function getNavItems(t: any) {
  return [
    { label: t('landing.header.navFeatures'), href: '#features' },
    { label: t('landing.header.navPricing'), href: '#pricing' },
    { label: t('landing.header.navTutorials'), href: '#blog' },
    { label: t('landing.header.navMagazine'), href: '#magazine' },
  ];
}

export function LandingHeader() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isEitaaEnvironment } = useEitaa();
  const { t } = useTranslation();
  const navItems = getNavItems(t);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // در محیط ایتا header را ساده‌تر نمایش می‌دهیم
  if (isEitaaEnvironment) {
    return null; // یا می‌توانیم یک header ساده‌تر نمایش دهیم
  }

  return (
    <header
      className={`fixed top-0 right-0 left-0 z-50 transition-all duration-300 ${
        isScrolled ? 'bg-white shadow-md' : 'bg-transparent'
      }`}
      style={{ top: 'var(--tg-safe-area-inset-top, 0)' }}
      dir="rtl"
    >
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="flex items-center justify-between h-16 md:h-20">
          {/* Logo */}
          <Link href="/" className="flex items-center">
            <Image
              src={isScrolled ? '/landing/logo-shaback-light.png' : '/landing/shaback-logo-1.png'}
              alt="شبک"
              width={140}
              height={38}
              className="h-9 w-auto"
            />
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-8">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`text-sm font-medium transition-colors ${
                  isScrolled ? 'text-gray-700 hover:text-[#e41a1c]' : 'text-white/90 hover:text-white'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* CTA Buttons */}
          <div className="hidden md:flex items-center gap-3">
            <Link
              href="/signin"
              className={`text-sm font-medium transition-colors ${
                isScrolled ? 'text-gray-700 hover:text-[#e41a1c]' : 'text-white/90 hover:text-white'
              }`}
            >
              {t('landing.header.btnLogin')}
            </Link>
            <Link
              href="/signin"
              className={`text-sm font-medium px-5 py-2 rounded-full transition-colors ${
                isScrolled ? 'bg-[#e41a1c] hover:bg-[#c01618] text-white' : 'bg-white text-[#e41a1c] hover:bg-white/90'
              }`}
            >
              {t('landing.header.btnSignup')}
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button
            className={`md:hidden p-2 rounded-lg ${isScrolled ? 'text-gray-700 hover:text-[#e41a1c]' : 'text-white/90 hover:text-white'}`}
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="md:hidden bg-white border-t shadow-lg">
          <div className="container mx-auto px-4 py-4 flex flex-col gap-4">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-gray-700 font-medium py-2 border-b border-gray-100"
                onClick={() => setMobileOpen(false)}
              >
                {item.label}
              </Link>
            ))}
            <div className="flex gap-3 pt-2">
              <Link href="/signin" className="flex-1 text-center border border-[#e41a1c] text-[#e41a1c] py-2 rounded-full text-sm font-medium">
                {t('landing.header.btnLogin')}
              </Link>
              <Link href="/signin" className="flex-1 text-center bg-[#e41a1c] text-white py-2 rounded-full text-sm font-medium">
                {t('landing.header.btnSignup')}
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
