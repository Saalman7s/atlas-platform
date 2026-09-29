'use client';

import { motion } from 'motion/react';
import { Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';

function getTestimonials(t: any) {
  return [
    {
      text: t('landing.testimonials.testimonial1Text'),
      name: t('landing.testimonials.testimonial1Name'),
      role: t('landing.testimonials.testimonial1Role'),
      avatar: t('landing.testimonials.testimonial1Avatar'),
      color: 'bg-[#fde8e8] text-[#e41a1c]',
    },
    {
      text: t('landing.testimonials.testimonial2Text'),
      name: t('landing.testimonials.testimonial2Name'),
      role: t('landing.testimonials.testimonial2Role'),
      avatar: t('landing.testimonials.testimonial2Avatar'),
      color: 'bg-blue-100 text-blue-600',
    },
    {
      text: t('landing.testimonials.testimonial3Text'),
      name: t('landing.testimonials.testimonial3Name'),
      role: t('landing.testimonials.testimonial3Role'),
      avatar: t('landing.testimonials.testimonial3Avatar'),
      color: 'bg-pink-100 text-pink-600',
    },
    {
      text: t('landing.testimonials.testimonial4Text'),
      name: t('landing.testimonials.testimonial4Name'),
      role: t('landing.testimonials.testimonial4Role'),
      avatar: t('landing.testimonials.testimonial4Avatar'),
      color: 'bg-green-100 text-green-600',
    },
  ];
}

export function TestimonialsSection() {
  const { t } = useTranslation();
  const testimonials = getTestimonials(t);
  return (
    <section className="py-20 bg-gray-50" dir="rtl">
      <div className="container mx-auto px-4 max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <p className="text-[#e41a1c] font-semibold text-sm mb-2">{t('landing.testimonials.subtitle')}</p>
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            {t('landing.testimonials.heading')}
          </h2>
          <p className="text-gray-500 max-w-xl mx-auto">
            {t('landing.testimonials.description')}
          </p>
        </motion.div>

        <div className="grid sm:grid-cols-2 gap-6">
          {testimonials.map((t, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100"
            >
              <div className="flex gap-1 mb-4">
                {Array.from({ length: 5 }).map((_, j) => (
                  <Star key={j} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                ))}
              </div>
              <p className="text-gray-700 leading-relaxed mb-6 text-sm">"{t.text}"</p>
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${t.color}`}>
                  {t.avatar}
                </div>
                <div>
                  <div className="font-bold text-gray-900 text-sm">{t.name}</div>
                  <div className="text-gray-400 text-xs">{t.role}</div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
