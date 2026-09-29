'use client';

import { ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Link from 'next/link';
import { HexagonBadge } from '@/app/components/partials/common/hexagon-badge';
import { LogOut, LucideIcon, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { api } from '@/lib/axios';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface IQuickSettingsItem {
  icon: LucideIcon;
  title: string;
  description: string;
  actions: ReactNode;
}
type IQuickSettingsItems = Array<IQuickSettingsItem>;

const QuickSettings = () => {
  const { t } = useTranslation();
  const [isRevoking, setIsRevoking] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  const handleRevokeAll = async () => {
    setIsRevoking(true);
    try {
      await api.post('/api/v1/auth/sessions/revoke-all');
      toast.success(t('account.security.overview.quickSettings.revokeSuccess'));
      setShowConfirmDialog(false);
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || t('account.security.overview.quickSettings.revokeError'));
    } finally {
      setIsRevoking(false);
    }
  };

  const items: IQuickSettingsItems = [
    {
      icon: ShieldCheck,
      title: t('account.security.overview.quickSettings.enforce2faTitle'),
      description: t('account.security.overview.quickSettings.enforce2faDescription'),
      actions: <Switch size="sm" defaultChecked id="enforce-2fa" />,
    },
    {
      icon: LogOut,
      title: t('account.security.overview.quickSettings.logoutAllTitle'),
      description: t('account.security.overview.quickSettings.logoutAllDescription'),
      actions: (
        <Button variant="outline" onClick={() => setShowConfirmDialog(true)} disabled={isRevoking}>
          {t('account.security.overview.quickSettings.logoutAllAction')}
        </Button>
      ),
    },
  ];

  const renderItem = (item: IQuickSettingsItem, index: number) => {
    const isComingSoon = index === 0; // the enforce-2FA row is not wired up yet
    
    return (
      <CardContent
        key={index}
        className="border-b border-border flex items-center justify-between py-4 gap-2.5 relative"
      >
        {isComingSoon && (
          <div className="absolute inset-0 bg-background/60 backdrop-blur-[2px] z-10 flex items-center justify-center rounded">
            <div className="bg-primary/10 text-primary px-4 py-2 rounded-lg font-medium text-sm">
              {t('account.security.common.comingSoon')}
            </div>
          </div>
        )}
        <div className="flex items-center gap-3.5">
          <HexagonBadge
            stroke="stroke-input"
            fill="fill-muted/30"
            size="size-[50px]"
            badge={<item.icon className="text-xl text-muted-foreground" />}
          />
          <div className="flex flex-col gap-0.5">
            <span className="flex items-center gap-1.5 leading-none font-medium text-sm text-mono">
              {item.title}
            </span>
            <span className="text-sm text-secondary-foreground">
              {item.description}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2.5">{item.actions}</div>
      </CardContent>
    );
  };

  return (
    <>
      <Card>
        {items.map((item, index) => {
          return renderItem(item, index);
        })}
      </Card>

      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('account.security.overview.quickSettings.logoutAllTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('account.security.overview.quickSettings.confirmDescription')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('account.security.common.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={handleRevokeAll} disabled={isRevoking}>
              {isRevoking ? t('account.security.overview.quickSettings.revoking') : t('account.security.overview.quickSettings.confirmAction')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export { QuickSettings, type IQuickSettingsItem, type IQuickSettingsItems };
