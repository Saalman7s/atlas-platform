'use client';

import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';
import { PlatformGrid } from '../../components/platform-grid';

export function MultiPlatformSection() {
  const { t } = useTranslation();

  const platforms = [
    { id: 'eitaa', name: t('landing.simultaneousSending.multiPlatform.platforms.eitaa') },
    { id: 'rubika', name: t('landing.simultaneousSending.multiPlatform.platforms.rubika') },
    { id: 'gap', name: t('landing.simultaneousSending.multiPlatform.platforms.gap') },
    { id: 'bale', name: t('landing.simultaneousSending.multiPlatform.platforms.bale') },
  ];

  return (
    <section className="py-16 md:py-24 bg-white" dir="rtl">
      <div className="container mx-auto px-4 max-w-7xl">
        <div className="grid md:grid-cols-2 gap-8 md:gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <div className="text-sm font-bold text-[#f07071] mb-2">01.</div>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              {t('landing.simultaneousSending.multiPlatform.heading')}
            </h2>
            <p className="text-gray-500 text-base md:text-lg leading-relaxed">
              {t('landing.simultaneousSending.multiPlatform.description')}
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            <PlatformGrid platforms={platforms} showCheck />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
