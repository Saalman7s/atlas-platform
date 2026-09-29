'use client';

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import { useAuthStore } from '@/store/authStore';

const STORAGE_KEY = 'account_visibility_v1';

interface VisibilitySettings {
  showEmail: boolean;
  showPhone: boolean;
  showPasswordIndicator: boolean;
}

const defaultSettings: VisibilitySettings = {
  showEmail: true,
  showPhone: false,
  showPasswordIndicator: false,
};

const BasicSettings = () => {
  const { t } = useTranslation();
  const { user } = useAuthStore();
  const [settings, setSettings] = useState<VisibilitySettings>(defaultSettings);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) setSettings(JSON.parse(stored));
    } catch {
      // ignore
    }
  }, []);

  function updateSetting(key: keyof VisibilitySettings, value: boolean) {
    const updated = { ...settings, [key]: value };
    setSettings(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }

  return (
    <Card className="min-w-full">
      <CardHeader>
        <CardTitle>{t('account.editProfile.basicSettings.title')}</CardTitle>
      </CardHeader>
      <CardContent className="kt-scrollable-x-auto pb-3 p-0">
        <Table className="align-middle text-sm text-muted-foreground">
          <TableBody>
            <TableRow>
              <TableCell className="py-3 min-w-36 text-secondary-foreground font-normal">
                {t('account.editProfile.basicSettings.showEmail')}
              </TableCell>
              <TableCell className="py-3 text-sm text-foreground font-normal">
                {user?.email || t('account.editProfile.basicSettings.noEmail')}
              </TableCell>
              <TableCell className="py-3 text-end">
                <div className="flex items-center justify-end gap-2">
                  <Label htmlFor="show-email" className="text-xs text-muted-foreground">
                    {settings.showEmail
                      ? t('account.editProfile.basicSettings.visible')
                      : t('account.editProfile.basicSettings.hidden')}
                  </Label>
                  <Switch
                    id="show-email"
                    size="sm"
                    checked={settings.showEmail}
                    onCheckedChange={(v) => updateSetting('showEmail', v)}
                  />
                </div>
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="py-3 text-secondary-foreground font-normal">
                {t('account.editProfile.basicSettings.showPhone')}
              </TableCell>
              <TableCell className="py-3 text-foreground font-normal text-sm">
                {user?.phone || '—'}
              </TableCell>
              <TableCell className="py-3 text-end">
                <div className="flex items-center justify-end gap-2">
                  <Label htmlFor="show-phone" className="text-xs text-muted-foreground">
                    {settings.showPhone
                      ? t('account.editProfile.basicSettings.visible')
                      : t('account.editProfile.basicSettings.hidden')}
                  </Label>
                  <Switch
                    id="show-phone"
                    size="sm"
                    checked={settings.showPhone}
                    onCheckedChange={(v) => updateSetting('showPhone', v)}
                  />
                </div>
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="py-3 text-secondary-foreground font-normal">
                {t('account.editProfile.basicSettings.showPasswordStatus')}
              </TableCell>
              <TableCell className="py-3 text-secondary-foreground font-normal text-sm">
                {t('account.editProfile.basicSettings.passwordIndicator')}
              </TableCell>
              <TableCell className="py-3 text-end">
                <div className="flex items-center justify-end gap-2">
                  <Label htmlFor="show-password" className="text-xs text-muted-foreground">
                    {settings.showPasswordIndicator
                      ? t('account.editProfile.basicSettings.visible')
                      : t('account.editProfile.basicSettings.hidden')}
                  </Label>
                  <Switch
                    id="show-password"
                    size="sm"
                    checked={settings.showPasswordIndicator}
                    onCheckedChange={(v) => updateSetting('showPasswordIndicator', v)}
                  />
                </div>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};

export { BasicSettings };
