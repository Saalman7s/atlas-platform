'use client';

import Image from 'next/image';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';

const images = [
  '/landing/mobile-app-img-gallary-8.jpg',
  '/landing/mobile-app-img-gallary-9.jpg',
  '/landing/mobile-app-img-gallary-10.jpg',
  '/landing/mobile-app-img-gallary-11.jpg',
  '/landing/mobile-app-img-gallary-12.jpg',
  '/landing/mobile-app-img-gallary-13.jpg',
];

export function GallerySection() {
  const { t } = useTranslation();

  return (
    <section className="py-20 bg-white" dir="rtl">
      <div className="container mx-auto px-4 max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <p className="text-[#e41a1c] font-semibold text-sm mb-2">{t('landing.gallery.subtitle')}</p>
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            {t('landing.gallery.title.beforeSpan')}{' '}
            <span className="text-[#e41a1c]">{t('landing.gallery.title.span')}</span>
          </h2>
          <p className="text-gray-500 max-w-2xl mx-auto">
            {t('landing.gallery.description')}
          </p>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {images.map((src, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className="rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-shadow"
            >
              <Image
                src={src}
                alt={t('landing.gallery.imageAlt', { number: i + 1 })}
                width={400}
                height={300}
                className="w-full h-48 object-cover"
              />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
