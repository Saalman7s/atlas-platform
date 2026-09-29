'use client';

import Image from 'next/image';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';

export function TeamSection() {
  const { t } = useTranslation();
  return (
    <section className="py-16 md:py-24 bg-white" dir="rtl">
      <div className="container mx-auto px-4 max-w-3xl text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <Image
            src="/landing/Achievement-bro.svg"
            alt={t('landing.aboutUs.team.imageAlt')}
            width={280}
            height={220}
            className="w-full max-w-[280px] mx-auto mb-8"
          />
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">{t('landing.aboutUs.team.heading')}</h2>
          <p className="text-gray-500 text-base md:text-lg leading-relaxed">
            {t('landing.aboutUs.team.description')}
          </p>
        </motion.div>
      </div>
    </section>
  );
}
