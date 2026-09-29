'use client';

import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

function getStats(t: any) {
  return [
    { value: 3, suffix: t('landing.stats.minuteSuffix'), label: t('landing.stats.stat1Label'), desc: t('landing.stats.stat1Desc') },
    { value: 20, suffix: '+', label: t('landing.stats.stat2Label'), desc: t('landing.stats.stat2Desc') },
    { value: 95, suffix: '%', label: t('landing.stats.stat3Label'), desc: t('landing.stats.stat3Desc') },
    { value: 75, suffix: '%', label: t('landing.stats.stat4Label'), desc: t('landing.stats.stat4Desc') },
  ];
}

function StatCard({ stat, index, trigger }: { stat: ReturnType<typeof getStats>[0]; index: number; trigger: boolean }) {
  const [count, setCount] = useState(0);
  const started = useRef(false);

  useEffect(() => {
    if (!trigger || started.current) return;
    started.current = true;
    const duration = 1500;
    const startTime = Date.now();
    const tick = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      setCount(Math.floor(progress * stat.value));
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [trigger, stat.value]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.1 }}
      className="text-center p-6 rounded-2xl bg-gray-50 border border-gray-100"
    >
      <div className="text-4xl font-black text-[#e41a1c] mb-1">
        {count}{stat.suffix}
      </div>
      <div className="font-bold text-gray-900 mb-2">{stat.label}</div>
      <p className="text-gray-400 text-sm leading-relaxed">{stat.desc}</p>
    </motion.div>
  );
}

export function StatsSection() {
  const [trigger, setTrigger] = useState(false);
  const { t } = useTranslation();
  const stats = getStats(t);

  return (
    <section className="py-20 bg-white" dir="rtl">
      <div className="container mx-auto px-4 max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          onViewportEnter={() => setTrigger(true)}
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            {t('landing.stats.heading1')} <span className="text-[#e41a1c]">{t('landing.stats.heading2')}</span> {t('landing.stats.heading3')}
          </h2>
          <p className="text-gray-500 max-w-xl mx-auto">
            {t('landing.stats.description')}
          </p>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((s, i) => (
            <StatCard key={i} stat={s} index={i} trigger={trigger} />
          ))}
        </div>
      </div>
    </section>
  );
}
