'use client';

import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';
import { useEitaa } from '@/providers/eitaa-provider';
import { Layers, Clock, BarChart2, Zap } from 'lucide-react';

function getFeatureItems(t: any) {
  return [
    {
      num: '۱',
      icon: <Layers className="w-6 h-6" />,
      title: t('landing.features.item1.title'),
      desc: t('landing.features.item1.desc'),
    },
    {
      num: '۲',
      icon: <Clock className="w-6 h-6" />,
      title: t('landing.features.item2.title'),
      desc: t('landing.features.item2.desc'),
    },
    {
      num: '۳',
      icon: <BarChart2 className="w-6 h-6" />,
      title: t('landing.features.item3.title'),
      desc: t('landing.features.item3.desc'),
    },
    {
      num: '۴',
      icon: <Zap className="w-6 h-6" />,
      title: t('landing.features.item4.title'),
      desc: t('landing.features.item4.desc'),
    },
  ];
}

export function FeaturesSection() {
  const { t } = useTranslation();
  const { isEitaaEnvironment } = useEitaa();
  const items = getFeatureItems(t);

  return (
    <section className={`${isEitaaEnvironment ? 'py-12' : 'py-20'} bg-gray-50`} id="features-detail">
      <div className="container mx-auto px-4 max-w-6xl" dir="rtl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            {t('landing.features.title.beforeSpan')}{' '}
            <span className="text-[#e41a1c]">{t('landing.features.title.span')}</span>{' '}
            {t('landing.features.title.afterSpan')}
          </h2>
          <p className="text-gray-500 text-lg max-w-2xl mx-auto">
            {t('landing.features.subtitle')}
          </p>
        </motion.div>

        <div className="grid sm:grid-cols-2 gap-6">
          {items.map((item, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm hover:shadow-md transition-shadow flex gap-5"
            >
              <div className="flex-shrink-0">
                <div className="w-12 h-12 bg-[#e41a1c] text-white rounded-2xl flex items-center justify-center">
                  {item.icon}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#f07071] font-bold mb-1">{item.num}</div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">{item.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{item.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
