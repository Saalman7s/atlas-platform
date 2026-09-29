'use client';

import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'motion/react';
import { Clock, BarChart2, Layers, Zap } from 'lucide-react';
import { useTranslation } from 'react-i18next';

function getPlatforms(t: any) {
  return [
    { id: 'rubika', name: t('landing.platforms.rubika') },
    { id: 'eitaa', name: t('landing.platforms.eitaa') },
    { id: 'bale', name: t('landing.platforms.bale') },
    { id: 'gap', name: t('landing.platforms.gap') },
    { id: 'igap', name: t('landing.platforms.igap') },
  ];
}

function getFeatures(t: any) {
  return [
    {
      icon: <Clock className="w-5 h-5" />,
      title: t('landing.platforms.feature1Title'),
      desc: t('landing.platforms.feature1Desc'),
    },
    {
      icon: <Layers className="w-5 h-5" />,
      title: t('landing.platforms.feature2Title'),
      desc: t('landing.platforms.feature2Desc'),
    },
    {
      icon: <BarChart2 className="w-5 h-5" />,
      title: t('landing.platforms.feature3Title'),
      desc: t('landing.platforms.feature3Desc'),
    },
    {
      icon: <Zap className="w-5 h-5" />,
      title: t('landing.platforms.feature4Title'),
      desc: t('landing.platforms.feature4Desc'),
    },
  ];
}

export function PlatformsSection() {
  const { t } = useTranslation();
  const platforms = getPlatforms(t);
  const features = getFeatures(t);
  return (
    <section className="py-20 bg-white" id="features">
      <div className="container mx-auto px-4 max-w-6xl" dir="rtl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-14"
        >
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            {t('landing.platforms.heading1')} <span className="text-[#e41a1c]">{t('landing.platforms.heading2')}</span> {t('landing.platforms.heading3')}
          </h2>
          <p className="text-gray-500 text-lg max-w-2xl mx-auto">
            {t('landing.platforms.description')}
          </p>
        </motion.div>

        {/* Platform logos */}
        <div className="flex flex-wrap justify-center gap-6 mb-16">
          {platforms.map((p, i) => (
            <motion.div
              key={p.id}
              initial={{ opacity: 0, scale: 0.8 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="flex flex-col items-center gap-2"
            >
              <div className="w-16 h-16 rounded-2xl bg-gray-50 border border-gray-100 flex items-center justify-center shadow-sm hover:shadow-md transition-shadow">
                <Image
                  src={`/media/brand-logos/${p.id}.svg`}
                  alt={p.name}
                  width={40}
                  height={40}
                  className="w-10 h-10"
                />
              </div>
              <span className="text-xs text-gray-500">{p.name}</span>
            </motion.div>
          ))}
        </div>

        {/* Feature cards */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((f, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="bg-gray-50 rounded-2xl p-6 hover:bg-[#fff5f5] hover:border-[#fde8e8] border border-transparent transition-all group"
            >
              <div className="w-10 h-10 bg-[#fde8e8] text-[#e41a1c] rounded-xl flex items-center justify-center mb-4 group-hover:bg-[#e41a1c] group-hover:text-white transition-colors">
                {f.icon}
              </div>
              <h3 className="font-bold text-gray-900 mb-2">{f.title}</h3>
              <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>

        <div className="text-center mt-10">
          <Link
            href="#features"
            className="inline-flex items-center gap-2 text-[#e41a1c] font-medium hover:text-[#c01618]"
          >
            {t('landing.platforms.viewAllFeatures')} ←
          </Link>
        </div>
      </div>
    </section>
  );
}
