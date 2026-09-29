'use client';

import { motion } from 'framer-motion';
import { transition } from './onboarding-wizard-shared';

export interface StepDotsProps {
  current: number;
  total: number;
}

export function StepDots({ current, total }: StepDotsProps) {
  return (
    <div className="flex items-center gap-1.5 justify-center">
      {Array.from({ length: total }).map((_, i) => (
        <motion.div
          key={i}
          animate={{
            width: i + 1 === current ? 20 : 6,
            backgroundColor: i + 1 <= current ? 'var(--color-primary)' : 'var(--color-muted)',
          }}
          transition={transition}
          className="h-1.5 rounded-full"
        />
      ))}
    </div>
  );
}
