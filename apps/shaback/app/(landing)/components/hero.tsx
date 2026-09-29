'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEitaa } from '@/providers/eitaa-provider';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { WaveDivider } from './wave-divider';

export function HeroSection() {
  const { isEitaaEnvironment } = useEitaa();
  const { t } = useTranslation();

  return (
    <section
      className={`relative ${isEitaaEnvironment ? 'min-h-[80vh]' : 'min-h-screen'} flex items-center overflow-hidden`}
      style={{
        background:
          'linear-gradient(135deg, #e41a1c 0%, #c01618 50%, #8a1011 100%)',
        paddingTop: isEitaaEnvironment ? 'var(--tg-safe-area-inset-top, 1rem)' : undefined,
      }}
    >
      {/* Background pattern */}
      <div className="absolute inset-0 opacity-10">
        <Image
          src="/landing/dot-grid.webp"
          alt=""
          fill
          className="object-cover"
        />
      </div>

      <div className="relative z-10 container mx-auto px-4 max-w-6xl pt-24 pb-16">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          {/* Text */}
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7 }}
            className="text-right"
          >
            <div className="inline-flex items-center gap-2 bg-white/20 text-white text-sm px-4 py-1.5 rounded-full mb-6">
              <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
              {t('landing.hero.betaBadge')}
            </div>

            <h1 className="text-4xl md:text-5xl font-bold text-white leading-tight mb-6">
              {t('landing.hero.mainTitle1')}{' '}
              <span className="text-yellow-300">{t('landing.hero.mainTitle2')}</span> {t('landing.hero.mainTitle3')}
            </h1>

            <p className="text-white/80 text-lg leading-relaxed mb-8">
              {t('landing.hero.description')}
            </p>

            <div className="flex flex-wrap gap-4">
              <Link
                href="/signin"
                className="bg-white text-[#c01618] font-bold px-8 py-3.5 rounded-full hover:bg-yellow-300 hover:text-[#8a1011] transition-all shadow-lg"
              >
                {t('landing.hero.ctaStart')}
              </Link>
              <Link
                href="#features"
                className="border-2 border-white/60 text-white font-medium px-8 py-3.5 rounded-full hover:bg-white/10 transition-all"
              >
                {t('landing.hero.ctaLearnMore')}
              </Link>
            </div>

            {/* Platform logos */}
            <div className="flex items-center gap-4 mt-10">
              <span className="text-white/60 text-sm">{t('landing.hero.supportedPlatforms')}</span>
              {['rubika', 'bale', 'eitaa', 'gap', 'igap'].map((p) => (
                <Image
                  key={p}
                  src={`/media/brand-logos/${p}.svg`}
                  alt={p}
                  width={32}
                  height={32}
                  className="w-8 h-8 rounded-lg bg-white/20 p-1"
                />
              ))}
            </div>
          </motion.div>

          {/* Hero Image */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="flex justify-center"
          >
            <Image
              src="/landing/07/Chat-bot-amico-1.svg"
              alt="داشبورد شبک"
              width={600}
              height={500}
              className="w-full max-w-lg drop-shadow-2xl"
            />
          </motion.div>
        </div>
      </div>

      {/* Wave bottom */}
      <WaveDivider position="bottom" color="white" className="absolute bottom-0 left-0 right-0" />
    </section>
  );
}
