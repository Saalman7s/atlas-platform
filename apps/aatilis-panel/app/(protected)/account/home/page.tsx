'use client';

import { Fragment, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAccount, useUpdateAccount } from '@/hooks/useAPI';
import { Container } from '@/components/common/container';
import { Toolbar, ToolbarHeading } from '@/layouts/main/components/toolbar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import { SquarePen, X, Check } from 'lucide-react';

function toJalali(date: string | Date | null | undefined): string {
  if (!date) return '—';
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(new Date(date));
  } catch {
    return String(date);
  }
}

export default function AccountHomePage() {
  const { t } = useTranslation();
  const { data: account, isLoading } = useAccount();
  const updateAccount = useUpdateAccount();

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  function startEdit() {
    setName(account?.name ?? '');
    setPhone(account?.phone ?? '');
    setEditing(true);
  }

  function cancelEdit() {
    setEditing(false);
  }

  async function saveEdit() {
    try {
      await updateAccount.mutateAsync({ name, phone: phone || null });
      toast.success(t('pages.account.profileUpdated'));
      setEditing(false);
    } catch (err: any) {
      toast.error(err.message || t('common.messages.error'));
    }
  }

  const roleName: Record<string, string> = {
    USER: t('pages.account.roles.USER'),
    ADMIN: t('pages.account.roles.ADMIN'),
    SUPPORT: t('pages.account.roles.SUPPORT'),
  };

  return (
    <Fragment>
      <Toaster />
      <Container>
        <Toolbar>
          <ToolbarHeading
            title={t('pages.account.profile')}
            description={t('pages.account.profileDescription')}
          />
        </Toolbar>
      </Container>

      <Container>
        <div className="max-w-2xl">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>{t('pages.account.profile')}</CardTitle>
              {!editing && (
                <Button variant="outline" size="sm" onClick={startEdit} className="gap-2">
                  <SquarePen className="w-4 h-4" />
                  {t('pages.account.editProfile')}
                </Button>
              )}
            </CardHeader>
            <CardContent className="space-y-5">
              {isLoading ? (
                <div className="space-y-4">
                  {[...Array(4)].map((_, i) => (
                    <div key={i} className="flex items-center gap-4">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-4 w-48" />
                    </div>
                  ))}
                </div>
              ) : editing ? (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label>{t('pages.account.name')}</Label>
                    <Input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={t('pages.account.name')}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t('pages.account.phone')}</Label>
                    <Input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={t('pages.account.phonePlaceholder')}
                      dir="ltr"
                    />
                  </div>
                  <div className="flex gap-2 pt-2">
                    <Button
                      onClick={saveEdit}
                      disabled={updateAccount.isPending}
                      size="sm"
                      className="gap-2"
                    >
                      <Check className="w-4 h-4" />
                      {updateAccount.isPending
                        ? t('pages.account.saving')
                        : t('pages.account.saveChanges')}
                    </Button>
                    <Button variant="outline" size="sm" onClick={cancelEdit} className="gap-2">
                      <X className="w-4 h-4" />
                      {t('common.buttons.cancel')}
                    </Button>
                  </div>
                </div>
              ) : (
                <table className="w-full text-sm">
                  <tbody className="divide-y">
                    <tr>
                      <td className="py-3 w-32 text-muted-foreground">{t('pages.account.name')}</td>
                      <td className="py-3 font-medium">{account?.name || '—'}</td>
                    </tr>
                    <tr>
                      <td className="py-3 text-muted-foreground">{t('pages.account.email')}</td>
                      <td className="py-3 font-medium" dir="ltr">{account?.email || '—'}</td>
                    </tr>
                    <tr>
                      <td className="py-3 text-muted-foreground">{t('pages.account.phone')}</td>
                      <td className="py-3 font-medium" dir="ltr">{account?.phone || '—'}</td>
                    </tr>
                    <tr>
                      <td className="py-3 text-muted-foreground">{t('pages.account.role')}</td>
                      <td className="py-3">
                        <Badge variant="outline">
                          {roleName[account?.role] ?? account?.role ?? '—'}
                        </Badge>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 text-muted-foreground">{t('pages.account.memberSince')}</td>
                      <td className="py-3">{toJalali(account?.createdAt)}</td>
                    </tr>
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        </div>
      </Container>
    </Fragment>
  );
}
