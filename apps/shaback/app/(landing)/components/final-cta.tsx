'use client';

import { useTranslation } from 'react-i18next';
import Link from 'next/link';
import { motion } from 'motion/react';
import { WaveDivider } from './wave-divider';

interface FinalCTAProps {
  title: string;
  subtitle?: string;
  primaryText?: string;
  primaryLink?: string;
  secondaryText?: string;
  secondaryLink?: string;
}

export function FinalCTA({
  title,
  subtitle,
  primaryText,
  primaryLink = '/signup',
  secondaryText,
  secondaryLink,
}: FinalCTAProps) {
  const { t } = useTranslation();
  const displayPrimaryText = primaryText ?? t('landing.finalCta.defaultButtonText');

  return (
    <section
      className="relative overflow-hidden py-16 md:py-24"
      style={{ background: 'linear-gradient(135deg, #e41a1c 0%, #c01618 50%, #8a1011 100%)' }}
      dir="rtl"
    >
      <WaveDivider position="top" color="white" className="absolute top-0 left-0 right-0" />

      <div className="relative z-10 container mx-auto px-4 max-w-3xl text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">{title}</h2>
          {subtitle && <p className="text-white/80 text-lg mb-8">{subtitle}</p>}

          <div className="flex flex-wrap justify-center gap-4">
            <Link
              href={primaryLink}
              className="bg-white text-[#c01618] font-bold px-8 py-3.5 rounded-full hover:bg-yellow-300 hover:text-[#8a1011] transition-all shadow-lg"
            >
              {displayPrimaryText}
            </Link>
            {secondaryText && secondaryLink && (
              <Link
                href={secondaryLink}
                className="border-2 border-white/60 text-white font-medium px-8 py-3.5 rounded-full hover:bg-white/10 transition-all"
              >
                {secondaryText}
              </Link>
            )}
          </div>
        </motion.div>
      </div>

      <WaveDivider position="bottom" color="white" className="absolute bottom-0 left-0 right-0" />
    </section>
  );
}
