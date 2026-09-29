'use client';

import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';
import { Filter, Search, CheckCircle2, Archive, MessageSquareText, Users } from 'lucide-react';

export function FeaturesListSection() {
  const { t } = useTranslation();

  const features = [
    { icon: <Filter className="w-5 h-5" />, text: t('landing.unifiedComments.featuresList.filter') },
    { icon: <Search className="w-5 h-5" />, text: t('landing.unifiedComments.featuresList.search') },
    { icon: <CheckCircle2 className="w-5 h-5" />, text: t('landing.unifiedComments.featuresList.markRead') },
    { icon: <Archive className="w-5 h-5" />, text: t('landing.unifiedComments.featuresList.archive') },
    { icon: <MessageSquareText className="w-5 h-5" />, text: t('landing.unifiedComments.featuresList.templates') },
    { icon: <Users className="w-5 h-5" />, text: t('landing.unifiedComments.featuresList.teamwork') },
  ];

  return (
    <section className="py-16 md:py-24 bg-gray-50" dir="rtl">
      <div className="container mx-auto px-4 max-w-5xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">{t('landing.unifiedComments.featuresList.heading')}</h2>
          <p className="text-gray-500 text-lg max-w-xl mx-auto">
            {t('landing.unifiedComments.featuresList.subheading')}
          </p>
        </motion.div>

        <div className="grid sm:grid-cols-2 gap-4">
          {features.map((f, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className="flex items-center gap-4 bg-white rounded-2xl p-5 border border-gray-100 shadow-sm"
            >
              <div className="flex-shrink-0 w-10 h-10 bg-[#fde8e8] text-[#e41a1c] rounded-xl flex items-center justify-center">
                {f.icon}
              </div>
              <p className="text-gray-700 text-sm font-medium">{f.text}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
