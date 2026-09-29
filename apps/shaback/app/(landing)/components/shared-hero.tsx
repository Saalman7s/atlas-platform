'use client';

import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'motion/react';
import { useEitaa } from '@/providers/eitaa-provider';
import { useTranslation } from 'react-i18next';
import { WaveDivider } from './wave-divider';

interface SharedHeroProps {
  icon?: string;
  title: string;
  subtitle?: string;
  description?: string;
  ctaText?: string;
  ctaLink?: string;
}

export function SharedHero({
  icon,
  title,
  subtitle,
  description,
  ctaText,
  ctaLink = '/signup',
}: SharedHeroProps) {
  const { isEitaaEnvironment } = useEitaa();
  const { t } = useTranslation();
  const finalCtaText = ctaText ?? t('landing.sharedHero.ctaDefault');

  return (
    <section
      className="relative overflow-hidden pt-32 pb-24 md:pt-40 md:pb-28"
      style={{
        background: 'linear-gradient(135deg, #e41a1c 0%, #c01618 50%, #8a1011 100%)',
        paddingTop: isEitaaEnvironment ? 'var(--tg-safe-area-inset-top, 1rem)' : undefined,
      }}
    >
      <div className="absolute inset-0 opacity-10">
        <Image src="/landing/dot-grid.webp" alt="" fill className="object-cover" />
      </div>

      <div className="relative z-10 container mx-auto px-4 max-w-4xl text-center" dir="rtl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          {icon && <div className="text-5xl mb-6">{icon}</div>}

          <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white leading-tight mb-4">
            {title}
          </h1>

          {subtitle && (
            <p className="text-yellow-300 text-lg md:text-xl font-medium mb-4">{subtitle}</p>
          )}

          {description && (
            <p className="text-white/80 text-base md:text-lg leading-relaxed max-w-2xl mx-auto mb-8">
              {description}
            </p>
          )}

          {finalCtaText && (
            <Link
              href={ctaLink}
              className="inline-block bg-white text-[#c01618] font-bold px-8 py-3.5 rounded-full hover:bg-yellow-300 hover:text-[#8a1011] transition-all shadow-lg"
            >
              {finalCtaText}
            </Link>
          )}
        </motion.div>
      </div>

      <WaveDivider position="bottom" color="white" className="absolute bottom-0 left-0 right-0" />
    </section>
  );
}
