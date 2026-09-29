// Source: vendor/metronic/metronic-tailwind-react-concepts/app/store-inventory/components/product-form-sheet.tsx (Dialog pattern per docs/guides/TEMPLATE.md)
'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { appToast } from '@/components/common/app-toast';
import { cn } from '@/lib/utils';
import { useWalletTopup } from '@/hooks/use-wallet';
import { formatToman, QUICK_TOPUP_AMOUNTS } from './wallet-utils';

interface WalletTopupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId?: string | null;
}

export function WalletTopupDialog({ open, onOpenChange, workspaceId }: WalletTopupDialogProps) {
  const { t } = useTranslation();
  const [amount, setAmount] = useState<number | ''>('');
  const topup = useWalletTopup(workspaceId);

  const handleSubmit = () => {
    const numeric = Number(amount);
    if (!numeric || numeric <= 0) {
      appToast.error(t('workspace.wallet.topupDialog.amountRequired'));
      return;
    }

    topup.mutate(numeric, {
      onSuccess: (data) => {
        if (!data?.payment_url) {
          appToast.error(t('workspace.wallet.topupDialog.paymentUrlMissing'));
          return;
        }
        window.location.href = data.payment_url;
      },
      onError: (error: any) => {
        const detail = error?.response?.data?.detail;
        appToast.error(
          typeof detail === 'string' ? detail : t('workspace.wallet.topupDialog.genericError'),
        );
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('workspace.wallet.topupDialog.title')}</DialogTitle>
        </DialogHeader>
        <DialogBody className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-2">
            {QUICK_TOPUP_AMOUNTS.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setAmount(value)}
                className={cn(
                  'rounded-lg border px-3 py-2 text-sm transition-colors',
                  amount === value
                    ? 'border-primary bg-primary/5 text-primary'
                    : 'border-border hover:border-primary/40',
                )}
              >
                {formatToman(value, t)}
              </button>
            ))}
          </div>
          <Input
            type="number"
            min={1}
            placeholder={t('workspace.wallet.topupDialog.customAmountPlaceholder')}
            value={amount}
            onChange={(event) =>
              setAmount(event.target.value ? Number(event.target.value) : '')
            }
          />
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">{t('workspace.wallet.topupDialog.cancel')}</Button>
          </DialogClose>
          <Button variant="primary" onClick={handleSubmit} disabled={topup.isPending}>
            {topup.isPending ? (
              <>
                <LoaderCircle className="size-4 animate-spin" />
                {t('workspace.wallet.topupDialog.submitting')}
              </>
            ) : (
              t('workspace.wallet.topupDialog.pay')
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
