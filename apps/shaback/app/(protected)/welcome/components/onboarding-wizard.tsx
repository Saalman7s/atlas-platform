'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toAbsoluteUrl } from '@/lib/helpers';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { getSteps, slideVariants, transition } from './onboarding-wizard-shared';
import { useOnboardingWizard } from './use-onboarding-wizard';
import { ProgressBar } from './progress-bar';
import { StepDots } from './step-dots';
import { StepWelcome } from './step-welcome';
import { StepWorkspace } from './step-workspace';
import { StepChannel } from './step-channel';
import { StepDone } from './step-done';

export function OnboardingWizard() {
  const { t } = useTranslation();
  const STEPS = getSteps(t);
  const {
    step,
    dir,
    workspaceName,
    dismissed,
    userName,
    goTo,
    handleSkipAll,
    handleFinish,
  } = useOnboardingWizard();

  return (
    <Dialog open={!dismissed} onOpenChange={() => {}}>
      <DialogContent
        className="max-w-md p-0 overflow-hidden gap-0"
        showCloseButton={false}
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        {/* Header */}
        <DialogHeader className="px-6 pt-5 pb-0 flex-row items-center justify-between space-y-0">
          <div className="flex items-center gap-2">
            <img
              src={toAbsoluteUrl('/media/brand-logos/shaback.svg')}
              alt={t('welcome.wizard.logoAlt')}
              className="h-6"
              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
            />
            <DialogTitle className="text-sm font-semibold text-muted-foreground">
              {t('welcome.wizard.title')}
            </DialogTitle>
          </div>
          <button
            onClick={handleSkipAll}
            className="rounded-full p-1.5 hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
            title={t('welcome.wizard.skipTitle')}
          >
            <X className="size-4" />
          </button>
          <DialogDescription className="sr-only">{t('welcome.wizard.srDescription')}</DialogDescription>
        </DialogHeader>

        {/* Progress */}
        <div className="px-6 pt-4 pb-2 space-y-2">
          <ProgressBar step={step} total={STEPS.length} />
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{t('welcome.wizard.stepOf', { step, total: STEPS.length })}</span>
            <StepDots current={step} total={STEPS.length} />
            <span>{STEPS[step - 1]?.label}</span>
          </div>
        </div>

        {/* Content */}
        <div className="px-6 pb-6 pt-2 overflow-y-auto max-h-[calc(100vh-200px)] min-h-[380px]">
          <AnimatePresence mode="wait" custom={dir}>
            <motion.div
              key={step}
              custom={dir}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={transition}
            >
              {step === 1 && (
                <StepWelcome
                  userName={userName}
                  onNext={() => goTo(2)}
                />
              )}
              {step === 2 && (
                <StepWorkspace onNext={() => goTo(3)} />
              )}
              {step === 3 && (
                <StepChannel
                  onNext={() => goTo(4)}
                  onSkip={() => goTo(4)}
                />
              )}
              {step === 4 && (
                <StepDone
                  workspaceName={workspaceName}
                  onFinish={handleFinish}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Back nav (مرحله ۲ به بعد) */}
        {step > 1 && step < 4 && (
          <div className="px-6 pb-4 -mt-2">
            <button
              onClick={() => goTo(step - 1)}
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              <ChevronRight className="size-3.5" />
              {t('welcome.wizard.previousStep')}
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
