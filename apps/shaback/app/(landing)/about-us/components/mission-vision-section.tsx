'use client';

import { motion } from 'motion/react';
import { Target, Eye } from 'lucide-react';
import { useTranslation } from 'react-i18next';

function getMissionItems(t: any) {
  return [
    t('landing.aboutUs.missionVision.mission.item1'),
    t('landing.aboutUs.missionVision.mission.item2'),
    t('landing.aboutUs.missionVision.mission.item3'),
  ];
}

function getVisionItems(t: any) {
  return [
    t('landing.aboutUs.missionVision.vision.item1'),
    t('landing.aboutUs.missionVision.vision.item2'),
    t('landing.aboutUs.missionVision.vision.item3'),
  ];
}

export function MissionVisionSection() {
  const { t } = useTranslation();
  const mission = getMissionItems(t);
  const vision = getVisionItems(t);
  return (
    <section className="py-16 md:py-24 bg-gray-50" dir="rtl">
      <div className="container mx-auto px-4 max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <div className="text-sm font-bold text-[#f07071] mb-2">{t('landing.aboutUs.missionVision.sectionNumber')}</div>
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">{t('landing.aboutUs.missionVision.heading')}</h2>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-6">
          {[
            { icon: <Target className="w-6 h-6" />, title: t('landing.aboutUs.missionVision.missionTitle'), items: mission },
            { icon: <Eye className="w-6 h-6" />, title: t('landing.aboutUs.missionVision.visionTitle'), items: vision },
          ].map((block, i) => (
            <motion.div
              key={block.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm"
            >
              <div className="w-12 h-12 bg-[#e41a1c] text-white rounded-2xl flex items-center justify-center mb-5">
                {block.icon}
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-4">{block.title}</h3>
              <ul className="space-y-3">
                {block.items.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-gray-500 text-sm leading-relaxed">
                    <span className="text-[#e41a1c] mt-1">●</span>
                    {item}
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
