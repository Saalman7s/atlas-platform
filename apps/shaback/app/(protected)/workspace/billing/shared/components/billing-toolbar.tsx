'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import {
  Toolbar,
  ToolbarActions,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/app/components/partials/common/toolbar';
import { History, ReceiptText } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface BillingToolbarProps {
  title: string;
  description: string;
  primaryHref: string;
  primaryLabel: string;
}

export function BillingToolbar({
  title,
  description,
  primaryHref,
  primaryLabel,
}: BillingToolbarProps) {
  const { t } = useTranslation();

  return (
    <Toolbar>
      <ToolbarHeading>
        <div className="flex items-center gap-2.5">
          <ToolbarPageTitle text={title} />
        </div>
        <ToolbarDescription>{description}</ToolbarDescription>
      </ToolbarHeading>
      <ToolbarActions>
        <Button variant="outline" asChild>
          <Link href="/workspace/billing/history">
            <History size={16} />
            {t('workspace.billing.shared.toolbar.paymentHistory')}
          </Link>
        </Button>
        <Button asChild>
          <Link href={primaryHref}>
            <ReceiptText size={16} />
            {primaryLabel}
          </Link>
        </Button>
      </ToolbarActions>
    </Toolbar>
  );
}
