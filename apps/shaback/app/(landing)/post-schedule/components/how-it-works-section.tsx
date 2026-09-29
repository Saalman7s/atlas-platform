'use client';

import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';

function getSteps(t: any) {
  return [
    { num: '۱', title: t('landing.postSchedule.howItWorks.step1Title'), desc: t('landing.postSchedule.howItWorks.step1Desc') },
    { num: '۲', title: t('landing.postSchedule.howItWorks.step2Title'), desc: t('landing.postSchedule.howItWorks.step2Desc') },
    { num: '۳', title: t('landing.postSchedule.howItWorks.step3Title'), desc: t('landing.postSchedule.howItWorks.step3Desc') },
    { num: '۴', title: t('landing.postSchedule.howItWorks.step4Title'), desc: t('landing.postSchedule.howItWorks.step4Desc') },
  ];
}

export function HowItWorksSection() {
  const { t } = useTranslation();
  const steps = getSteps(t);

  return (
    <section className="py-16 md:py-24 bg-white" dir="rtl">
      <div className="container mx-auto px-4 max-w-7xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            {t('landing.postSchedule.howItWorks.title')}
          </h2>
          <p className="text-gray-500 text-lg max-w-xl mx-auto">
            {t('landing.postSchedule.howItWorks.description')}
          </p>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map((s, i) => (
            <motion.div
              key={s.num}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="text-center"
            >
              <div className="w-12 h-12 bg-[#e41a1c] text-white rounded-2xl flex items-center justify-center font-bold text-lg mx-auto mb-4">
                {s.num}
              </div>
              <h3 className="font-bold text-gray-900 mb-2">{s.title}</h3>
              <p className="text-gray-500 text-sm leading-relaxed">{s.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
