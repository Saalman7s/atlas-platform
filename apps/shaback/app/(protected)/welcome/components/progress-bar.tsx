'use client';

import { motion } from 'framer-motion';

export interface ProgressBarProps {
  step: number;
  total: number;
}

export function ProgressBar({ step, total }: ProgressBarProps) {
  const pct = ((step - 1) / (total - 1)) * 100;
  return (
    <div className="relative w-full h-1 bg-muted rounded-full overflow-hidden">
      <motion.div
        className="absolute inset-y-0 start-0 bg-primary rounded-full"
        initial={false}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 0.4, ease: 'easeInOut' }}
      />
    </div>
  );
}
