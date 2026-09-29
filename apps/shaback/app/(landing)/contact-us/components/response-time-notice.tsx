'use client';

import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';

export function ResponseTimeNotice() {
  const { t } = useTranslation('landing');

  return (
    <section className="pb-16 md:pb-24 bg-white" dir="rtl">
      <div className="container mx-auto px-4 max-w-3xl">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="flex items-center gap-4 bg-[#fff5f5] border border-[#fde8e8] rounded-2xl px-6 py-5"
        >
          <span className="text-3xl flex-shrink-0">⏱️</span>
          <p className="text-gray-700 text-sm md:text-base">
            {t('contactUs.responseTimeNotice')}
          </p>
        </motion.div>
      </div>
    </section>
  );
}
