'use client';

import { motion } from 'framer-motion';
import { Rocket } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { toAbsoluteUrl } from '@/lib/helpers';
import { transition } from './onboarding-wizard-shared';

export interface StepWelcomeProps {
  onNext: () => void;
  userName: string;
}

export function StepWelcome({ onNext, userName }: StepWelcomeProps) {
  const { t } = useTranslation();
  const items = [
    { icon: '🗂️', label: t('welcome.stepWelcome.item1') },
    { icon: '📡', label: t('welcome.stepWelcome.item2') },
    { icon: '🚀', label: t('welcome.stepWelcome.item3') },
  ];
  return (
    <div className="flex flex-col items-center text-center gap-6 py-4">
      <motion.div
        initial={{ scale: 0.7, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.1, ...transition }}
      >
        <img
          src={toAbsoluteUrl('/media/illustrations/1.svg')}
          className="dark:hidden w-44 h-44 object-contain"
          alt=""
        />
        <img
          src={toAbsoluteUrl('/media/illustrations/1-dark.svg')}
          className="light:hidden w-44 h-44 object-contain"
          alt=""
        />
      </motion.div>

      <div className="space-y-2">
        <h2 className="text-2xl font-bold text-mono">
          {userName ? t('welcome.stepWelcome.greetingWithName', { name: userName }) : t('welcome.stepWelcome.greeting')}
        </h2>
        <p className="text-sm text-muted-foreground max-w-xs leading-relaxed">
          {t('welcome.stepWelcome.subtitle')}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-3 w-full text-xs">
        {items.map((item) => (
          <div
            key={item.label}
            className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-accent/60 border border-border"
          >
            <span className="text-xl">{item.icon}</span>
            <span className="text-muted-foreground font-medium">{item.label}</span>
          </div>
        ))}
      </div>

      <Button onClick={onNext} size="lg" className="w-full gap-2">
        <Rocket className="size-4" />
        {t('welcome.stepWelcome.startButton')}
      </Button>
    </div>
  );
}
