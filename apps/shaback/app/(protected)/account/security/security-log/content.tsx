// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/security/security-log/content.tsx
'use client';

import { Help } from '@/app/components/partials/common/help';
import { SecurityLog } from './components';

export function AccountSecurityLogContent() {
  return (
    <div className="grid gap-5 lg:gap-7.5">
      <SecurityLog />
      <Help />
    </div>
  );
}
