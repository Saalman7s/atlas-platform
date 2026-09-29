'use client';

import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { PlatformGrid } from '../../components/platform-grid';

function getPlatforms(t: any) {
  return [
    { id: 'eitaa', name: t('landing.postSchedule.platformSupport.platformEitaa') },
    { id: 'rubika', name: t('landing.postSchedule.platformSupport.platformRubika') },
    { id: 'gap', name: t('landing.postSchedule.platformSupport.platformGap') },
    { id: 'bale', name: t('landing.postSchedule.platformSupport.platformBale') },
  ];
}

export function PlatformSupportSection() {
  const { t } = useTranslation();
  const platforms = getPlatforms(t);

  return (
    <section className="py-16 md:py-24 bg-gray-50" dir="rtl">
      <div className="container mx-auto px-4 max-w-7xl">
        <div className="grid md:grid-cols-2 gap-8 md:gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="md:order-2"
          >
            <div className="text-sm font-bold text-[#f07071] mb-2">02.</div>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              {t('landing.postSchedule.platformSupport.title')}
            </h2>
            <p className="text-gray-500 text-base md:text-lg leading-relaxed">
              {t('landing.postSchedule.platformSupport.description')}
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="md:order-1"
          >
            <PlatformGrid platforms={platforms} showCheck />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
