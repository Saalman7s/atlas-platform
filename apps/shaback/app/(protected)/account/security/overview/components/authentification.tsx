'use client';

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Link from 'next/link';
import { SquarePen } from 'lucide-react';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import { api } from '@/lib/axios';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';

interface IdentityItem {
  id: string;
  provider: string;
  provider_user_id: string;
  is_verified: boolean;
  linked_at: string;
  last_used_at?: string | null;
}

// Built per render so the labels follow the active language.
function getProviderLabels(t: (key: string) => string): Record<string, string> {
  return {
    email: t('account.security.overview.authentification.providers.email'),
    password: t('account.security.overview.authentification.providers.password'),
    sms_otp: t('account.security.overview.authentification.providers.sms_otp'),
    bale_otp: t('account.security.overview.authentification.providers.bale_otp'),
    gap: t('account.security.overview.authentification.providers.gap'),
    gap_oauth: t('account.security.overview.authentification.providers.gap_oauth'),
    eitaa: t('account.security.overview.authentification.providers.eitaa'),
    rubika: t('account.security.overview.authentification.providers.rubika'),
  };
}

const providerLogos: Record<string, string> = {
  gap: '/media/brand-logos/gap.svg',
  gap_oauth: '/media/brand-logos/gap.svg',
  bale_otp: '/media/brand-logos/bale.svg',
  eitaa: '/media/brand-logos/eitaa.svg',
  rubika: '/media/brand-logos/rubika.svg',
  sms_otp: '/media/brand-logos/sms.svg',
};

const Authentification = () => {
  const { t } = useTranslation();
  const providerLabel = getProviderLabels(t);
  const [identities, setIdentities] = useState<IdentityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPasswordDialogOpen, setIsPasswordDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const loadIdentities = async () => {
    try {
      const { data } = await api.get<IdentityItem[]>('/api/v1/account/identities');
      setIdentities(data);
    } catch (err) {
      console.error('Error loading identities:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadIdentities();
  }, []);

  const hasPassword = identities.some((i) => i.provider === 'password');
  const hasSmsOtp = identities.some((i) => i.provider === 'sms_otp');
  const connectedProviders = identities.filter((i) => 
    ['gap', 'gap_oauth', 'bale_otp', 'eitaa', 'rubika'].includes(i.provider)
  );

  const availableProviders = [
    {
      value: 'gap_oauth',
      label: t('account.security.overview.authentification.providers.gap_oauth'),
      logo: '/media/brand-logos/gap.svg',
    },
    {
      value: 'bale_otp',
      label: t('account.security.overview.authentification.providers.bale'),
      logo: '/media/brand-logos/bale.svg',
    },
    {
      value: 'eitaa',
      label: t('account.security.overview.authentification.providers.eitaa'),
      logo: '/media/brand-logos/eitaa.svg',
    },
    {
      value: 'rubika',
      label: t('account.security.overview.authentification.providers.rubika'),
      logo: '/media/brand-logos/rubika.svg',
    },
  ].filter((p) => !connectedProviders.some((c) => c.provider === p.value));

  const handleUnlinkIdentity = async (item: IdentityItem) => {
    try {
      await api.post(`/api/v1/account/identities/${item.provider}/unlink`, {
        provider_user_id: item.provider_user_id,
      });
      await loadIdentities();
      toast.success(t('account.security.overview.authentification.unlinkSuccess'));
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || t('account.security.overview.authentification.unlinkError'));
    }
  };

  const handleChangePassword = async () => {
    // The current password is only required when one is already set.
    if (hasPassword && !oldPassword) {
      toast.error(t('account.security.overview.authentification.errorCurrentRequired'));
      return;
    }
    if (!newPassword || !confirmPassword) {
      toast.error(t('account.security.overview.authentification.errorAllFieldsRequired'));
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error(t('account.security.overview.authentification.errorMismatch'));
      return;
    }
    if (newPassword.length < 8) {
      toast.error(t('account.security.overview.authentification.errorTooShort'));
      return;
    }

    setSaving(true);
    try {
      // Without an existing password we hit the "set" endpoint instead.
      if (hasPassword) {
        await api.post('/api/v1/auth/password/change', {
          current_password: oldPassword,
          new_password: newPassword,
        });
      } else {
        await api.post('/api/v1/auth/password/set', {
          password: newPassword,
        });
      }
      setIsPasswordDialogOpen(false);
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      await loadIdentities(); // refresh identities so the UI reflects the change
      toast.success(
        hasPassword ? t('account.security.overview.authentification.changeSuccess') : t('account.security.overview.authentification.setSuccess'),
      );
    } catch (err: any) {
      toast.error(
        err?.response?.data?.detail ||
          (hasPassword ? t('account.security.overview.authentification.changeError') : t('account.security.overview.authentification.setError')),
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Card className="min-w-full">
        <CardHeader>
          <CardTitle>{t('account.security.overview.authentification.title')}</CardTitle>
        </CardHeader>
        <CardContent className="p-5 text-center text-muted-foreground">
          {t('account.security.common.loading')}
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="min-w-full">
        <CardHeader>
          <CardTitle>{t('account.security.overview.authentification.title')}</CardTitle>
        </CardHeader>
        <CardContent className="kt-scrollable-x-auto pb-3 p-0">
          <Table className="align-middle text-sm text-muted-foreground">
            <TableBody>
              <TableRow>
                <TableCell className="text-secondary-foreground font-normal">
                  {t('account.security.overview.authentification.password')}
                </TableCell>
                <TableCell className="text-secondary-foreground font-normal">
                  {hasPassword ? t('account.security.overview.authentification.enabled') : t('account.security.overview.authentification.notSet')}
                </TableCell>
                <TableCell className="text-end">
                  <Button variant="ghost" mode="icon" onClick={() => setIsPasswordDialogOpen(true)}>
                    <SquarePen size={16} className="text-blue-500" />
                  </Button>
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="text-secondary-foreground font-normal">
                  {t('account.security.overview.authentification.smsOtp')}
                </TableCell>
                <TableCell className="text-secondary-foreground font-normal">
                  {hasSmsOtp ? t('account.security.overview.authentification.enabled') : t('account.security.overview.authentification.notSet')}
                </TableCell>
                <TableCell className="text-end">
                  <Button mode="link" underlined="dashed" asChild>
                    <Link href="#">
                      {hasSmsOtp ? t('account.security.overview.authentification.manage') : t('account.security.overview.authentification.setup')}
                    </Link>
                  </Button>
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>{t('account.security.overview.authentification.loginWith')}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    {connectedProviders.map((provider) => (
                      <div
                        key={provider.id}
                        className="relative flex items-center justify-center size-8 bg-background rounded-full border border-input group"
                      >
                        <img
                          src={toAbsoluteUrl(providerLogos[provider.provider] || '/media/brand-logos/gap.svg')}
                          className="size-4"
                          alt={providerLabel[provider.provider]}
                        />
                        <button
                          onClick={() => handleUnlinkIdentity(provider)}
                          className="absolute -top-1 -right-1 size-4 bg-destructive text-white rounded-full text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                          title={t('account.security.overview.authentification.remove')}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                    {availableProviders.map((provider) => (
                      provider.value === 'eitaa' ? (
                        <Link
                          key={provider.value}
                          href="/eitaa"
                          className="flex items-center justify-center size-8 bg-muted/30 rounded-full border border-dashed border-input hover:bg-muted transition-colors"
                          title={t('account.security.overview.authentification.addProvider', { provider: provider.label })}
                        >
                          <img
                            src={toAbsoluteUrl(provider.logo)}
                            className="size-4 opacity-30"
                            alt={provider.label}
                          />
                        </Link>
                      ) : (
                        <div
                        key={provider.value}
                        className="flex items-center justify-center size-8 bg-muted/30 rounded-full border border-dashed border-input opacity-50 cursor-not-allowed"
                        title={t('account.security.overview.authentification.providerComingSoon', { provider: provider.label })}
                      >
                        <img
                          src={toAbsoluteUrl(provider.logo)}
                          className="size-4 opacity-30"
                          alt={provider.label}
                        />
                      </div>
                      )
                    ))}
                  </div>
                </TableCell>
                <TableCell className="text-end">
                  <Button variant="ghost" mode="icon" asChild>
                    <Link href="/eitaa">
                      <SquarePen size={16} className="text-blue-500" />
                    </Link>
                  </Button>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={isPasswordDialogOpen} onOpenChange={setIsPasswordDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {hasPassword ? t('account.security.overview.authentification.changeTitle') : t('account.security.overview.authentification.setTitle')}
            </DialogTitle>
            <DialogDescription>
              {hasPassword
                ? t('account.security.overview.authentification.changeDescription')
                : t('account.security.overview.authentification.setDescription')}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            {hasPassword && (
            <div className="grid gap-2">
              <Label htmlFor="old-password">
                {t('account.security.overview.authentification.currentPassword')}
              </Label>
              <Input
                id="old-password"
                type="password"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                placeholder={t('account.security.overview.authentification.currentPassword')}
              />
            </div>
            )}
            <div className="grid gap-2">
              <Label htmlFor="new-password">{t('account.security.overview.authentification.newPassword')}</Label>
              <Input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={t('account.security.overview.authentification.newPasswordPlaceholder')}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="confirm-password">
                {t('account.security.overview.authentification.confirmPassword')}
              </Label>
              <Input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder={t('account.security.overview.authentification.confirmPassword')}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsPasswordDialogOpen(false)}>
              {t('account.security.common.cancel')}
            </Button>
            <Button onClick={handleChangePassword} disabled={saving}>
              {saving
                ? hasPassword
                  ? t('account.security.overview.authentification.changing')
                  : t('account.security.overview.authentification.setting')
                : hasPassword
                  ? t('account.security.overview.authentification.changeTitle')
                  : t('account.security.overview.authentification.setTitle')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export { Authentification };
