'use client';

import { Fragment, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useChangePassword } from '@/hooks/useAPI';
import { Container } from '@/components/common/container';
import { Toolbar, ToolbarHeading } from '@/layouts/main/components/toolbar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';

export default function AccountSecurityPage() {
  const { t } = useTranslation();
  const changePassword = useChangePassword();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (newPassword !== confirmPassword) {
      toast.error('رمز عبور جدید و تأیید آن یکسان نیستند');
      return;
    }

    if (newPassword.length < 8) {
      toast.error('رمز عبور جدید باید حداقل ۸ کاراکتر باشد');
      return;
    }

    try {
      await changePassword.mutateAsync({ currentPassword, newPassword, confirmPassword });
      toast.success(t('pages.account.passwordChanged'));
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      toast.error(err.message || t('common.messages.error'));
    }
  }

  return (
    <Fragment>
      <Toaster />
      <Container>
        <Toolbar>
          <ToolbarHeading
            title={t('pages.account.security')}
            description={t('pages.account.securityDescription')}
          />
        </Toolbar>
      </Container>

      <Container>
        <div className="max-w-2xl">
          <Card>
            <CardHeader>
              <CardTitle>{t('pages.account.changePassword')}</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-1.5">
                  <Label htmlFor="current-password">
                    {t('pages.account.currentPassword')}
                  </Label>
                  <Input
                    id="current-password"
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder={t('pages.account.currentPasswordPlaceholder')}
                    required
                    autoComplete="current-password"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="new-password">
                    {t('pages.account.newPassword')}
                  </Label>
                  <Input
                    id="new-password"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder={t('pages.account.newPasswordPlaceholder')}
                    required
                    autoComplete="new-password"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="confirm-password">
                    {t('pages.account.confirmNewPassword')}
                  </Label>
                  <Input
                    id="confirm-password"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={t('pages.account.confirmNewPasswordPlaceholder')}
                    required
                    autoComplete="new-password"
                  />
                </div>

                <div className="flex justify-end pt-2">
                  <Button type="submit" disabled={changePassword.isPending}>
                    {changePassword.isPending
                      ? t('pages.account.changingPassword')
                      : t('pages.account.changePasswordBtn')}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </Container>
    </Fragment>
  );
}
