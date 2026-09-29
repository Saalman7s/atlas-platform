'use client';

import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { WaveDivider } from './wave-divider';

function useCountdown(targetDate: number) {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const calc = () => {
      const diff = targetDate - Date.now();
      if (diff <= 0) return;
      setTimeLeft({
        days: Math.floor(diff / 86400000),
        hours: Math.floor((diff % 86400000) / 3600000),
        minutes: Math.floor((diff % 3600000) / 60000),
        seconds: Math.floor((diff % 60000) / 1000),
      });
    };
    calc();
    const id = setInterval(calc, 1000);
    return () => clearInterval(id);
  }, [targetDate]);

  return timeLeft;
}

export function EarlyAccessSection() {
  const { t } = useTranslation();
  const targetRef = useRef(Date.now() + 15 * 24 * 60 * 60 * 1000);
  const { days, hours, minutes, seconds } = useCountdown(targetRef.current);

  const pad = (n: number) => String(n).padStart(2, '0');

  const countdownItems = [
    { key: 'seconds', label: t('landing.earlyAccess.countdownSeconds'), value: pad(seconds) },
    { key: 'minutes', label: t('landing.earlyAccess.countdownMinutes'), value: pad(minutes) },
    { key: 'hours', label: t('landing.earlyAccess.countdownHours'), value: pad(hours) },
    { key: 'days', label: t('landing.earlyAccess.countdownDays'), value: pad(days) },
  ];

  return (
    <section
      className="py-32 relative overflow-hidden"
      style={{ background: 'linear-gradient(0deg, #094364 0%, #1D1C2C 100%)' }}
      dir="rtl"
    >
      {/* Top wave - from white (stats) */}
      <WaveDivider position="top" color="white" className="absolute top-0 left-0 right-0 z-10" />

      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-10 right-10 w-64 h-64 bg-white rounded-full blur-3xl" />
        <div className="absolute bottom-10 left-10 w-48 h-48 bg-blue-300 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 container mx-auto px-4 max-w-4xl text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <div className="inline-flex items-center gap-2 bg-white/20 text-white text-sm px-4 py-1.5 rounded-full mb-6">
            <span className="w-2 h-2 bg-yellow-300 rounded-full animate-pulse" />
            {t('landing.earlyAccess.badge')}
          </div>

          <h2 className="text-3xl md:text-4xl font-black text-white mb-4">
            {t('landing.earlyAccess.title')}
          </h2>
          <p className="text-white/75 text-lg mb-10 max-w-2xl mx-auto leading-relaxed">
            {t('landing.earlyAccess.description')}
          </p>

          {/* Countdown */}
          <div className="flex justify-center gap-4 mb-10">
            {countdownItems.map((item) => (
              <div key={item.key} className="flex flex-col items-center">
                <div className="bg-white/15 backdrop-blur-md rounded-3xl w-20 h-20 md:w-24 md:h-24 flex items-center justify-center text-2xl md:text-3xl font-black text-white shadow-lg transition-all duration-500">
                  {item.value}
                </div>
                <span className="text-white/60 text-xs mt-2">{item.label}</span>
              </div>
            ))}
          </div>

          <Link
            href="/signin"
            className="inline-block bg-white text-[#094364] font-bold px-10 py-4 rounded-full hover:bg-blue-100 hover:text-[#1D1C2C] transition-all shadow-xl text-base"
          >
            {t('landing.earlyAccess.buttonText')}
          </Link>

          <p className="text-white/50 text-sm mt-4">
            {t('landing.earlyAccess.footer')}
          </p>
        </motion.div>
      </div>

      {/* Bottom wave - to gray-50 (testimonials) */}
      <WaveDivider position="bottom" color="#f9fafb" className="absolute bottom-0 left-0 right-0 z-10" />
    </section>
  );
}
