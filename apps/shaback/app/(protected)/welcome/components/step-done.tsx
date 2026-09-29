'use client';

import { motion } from 'framer-motion';
import { CheckCircle2, Send } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';

export interface StepDoneProps {
  onFinish: () => void;
  workspaceName: string;
}

export function StepDone({ onFinish, workspaceName }: StepDoneProps) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center text-center gap-6 py-4">
      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 20 }}
        className="size-20 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center"
      >
        <CheckCircle2 className="size-10 text-green-600 dark:text-green-400" />
      </motion.div>

      <div className="space-y-2">
        <h2 className="text-xl font-bold text-mono">{t('welcome.stepDone.heading')}</h2>
        <p className="text-sm text-muted-foreground max-w-xs leading-relaxed">
          {workspaceName
            ? t('welcome.stepDone.workspaceReady', { name: workspaceName })
            : t('welcome.stepDone.accountReady')}{' '}
          {t('welcome.stepDone.scheduleHint')}
        </p>
      </div>

      <div className="w-full space-y-2">
        <Button onClick={onFinish} size="lg" className="w-full gap-2">
          <Send className="size-4" />
          {t('welcome.stepDone.goToDashboard')}
        </Button>
      </div>
    </div>
  );
}
