'use client';

import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';
import { PlatformGrid } from '../../components/platform-grid';

export function SupportedPlatformsSection() {
  const { t } = useTranslation();

  const platforms = [
    { id: 'eitaa', name: t('landing.simultaneousSending.supportedPlatforms.platforms.eitaa'), description: t('landing.simultaneousSending.supportedPlatforms.fullSupport') },
    { id: 'rubika', name: t('landing.simultaneousSending.supportedPlatforms.platforms.rubika'), description: t('landing.simultaneousSending.supportedPlatforms.fullSupport') },
    { id: 'gap', name: t('landing.simultaneousSending.supportedPlatforms.platforms.gap'), description: t('landing.simultaneousSending.supportedPlatforms.fullSupport') },
    { id: 'bale', name: t('landing.simultaneousSending.supportedPlatforms.platforms.bale'), description: t('landing.simultaneousSending.supportedPlatforms.fullSupport') },
  ];

  return (
    <section className="py-16 md:py-24 bg-white" dir="rtl">
      <div className="container mx-auto px-4 max-w-7xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            {t('landing.simultaneousSending.supportedPlatforms.heading')}
          </h2>
          <p className="text-gray-500 text-lg max-w-xl mx-auto">
            {t('landing.simultaneousSending.supportedPlatforms.description')}
          </p>
        </motion.div>

        <PlatformGrid platforms={platforms} />
      </div>
    </section>
  );
}
