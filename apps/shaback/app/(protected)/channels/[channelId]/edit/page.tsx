'use client';

import { Fragment, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { api } from '@/lib/axios';
import { useWorkspaceStore } from '@/store/workspaceStore';
import type { Channel } from '@/types';
import { appToast } from '@/components/common/app-toast';
import { Container } from '@/components/common/container';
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
import {
  Toolbar,
  ToolbarActions,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/app/components/partials/common/toolbar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import { toAbsoluteUrl } from '@/lib/helpers';
import { getPlatformLabels, platformLogos } from '@/app/(protected)/channels/content';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Info, Shield } from 'lucide-react';

const formatDate = (value?: string | null) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('fa-IR');
};

export default function ChannelEditPage() {
  const { t } = useTranslation();
  const params = useParams();
  const router = useRouter();
  const channelId = params?.channelId as string;
  const activeWorkspaceId = useWorkspaceStore((state) => state.activeWorkspaceId);
  const fetchWorkspaces = useWorkspaceStore((state) => state.fetchWorkspaces);

  const [channel, setChannel] = useState<Channel | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    channel_name: '',
    channel_username: '',
    access_token: '',
    is_active: true,
  });

  useEffect(() => {
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  useEffect(() => {
    const loadChannel = async () => {
      if (!activeWorkspaceId || !channelId) return;
      setIsLoading(true);
      setError(null);
      try {
        const { data } = await api.get<Channel>(
          `/api/v1/workspaces/${activeWorkspaceId}/channels/${channelId}`,
        );
        setChannel(data);
        setForm({
          channel_name: data.channel_name ?? '',
          channel_username: data.channel_username ?? '',
          access_token: '',
          is_active: data.is_active ?? true,
        });
      } catch (err: any) {
        setError(err?.response?.data?.detail || t('channels.editPage.fetchError'));
      } finally {
        setIsLoading(false);
      }
    };
    loadChannel();
  }, [activeWorkspaceId, channelId, t]);

  const handleSave = async () => {
    if (!activeWorkspaceId || !channelId) return;
    setIsSaving(true);
    try {
      const payload = {
        channel_name: form.channel_name || undefined,
        channel_username: form.channel_username || undefined,
        access_token: form.access_token || undefined,
        is_active: form.is_active,
      };
      const { data } = await api.put<Channel>(
        `/api/v1/workspaces/${activeWorkspaceId}/channels/${channelId}`,
        payload,
      );
      setChannel(data);
      setForm((prev) => ({ ...prev, access_token: '' }));
      appToast.success(t('channels.editPage.saveSuccess'));
    } catch (err: any) {
      appToast.error(err?.response?.data?.detail || t('channels.editPage.saveError'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleTest = async () => {
    if (!activeWorkspaceId || !channelId) return;
    setIsTesting(true);
    try {
      const { data } = await api.post(
        `/api/v1/workspaces/${activeWorkspaceId}/channels/${channelId}/test`,
      );
      appToast.success(data?.message ?? t('channels.editPage.testSuccess'));
      const refresh = await api.get<Channel>(
        `/api/v1/workspaces/${activeWorkspaceId}/channels/${channelId}`,
      );
      setChannel(refresh.data);
    } catch (err: any) {
      appToast.error(err?.response?.data?.detail || t('channels.editPage.testError'));
    } finally {
      setIsTesting(false);
    }
  };

  const handleDelete = async () => {
    if (!activeWorkspaceId || !channelId) return;
    setIsDeleting(true);
    setShowDeleteDialog(false);
    try {
      const { data } = await api.delete(
        `/api/v1/workspaces/${activeWorkspaceId}/channels/${channelId}`,
      );
      appToast.success(data?.message ?? t('channels.editPage.disconnectSuccess'));
      router.push('/channels/all');
    } catch (err: any) {
      appToast.error(err?.response?.data?.detail || t('channels.editPage.disconnectError'));
    } finally {
      setIsDeleting(false);
    }
  };

  const handleLogoUpload = async (file?: File) => {
    if (!activeWorkspaceId || !channelId || !file) return;
    setIsUploadingLogo(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const { data } = await api.post<Channel>(
        `/api/v1/workspaces/${activeWorkspaceId}/channels/${channelId}/logo`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } },
      );
      setChannel(data);
      appToast.success(t('channels.editPage.logoSuccess'));
    } catch (err: any) {
      appToast.error(err?.response?.data?.detail || t('channels.editPage.logoError'));
    } finally {
      setIsUploadingLogo(false);
    }
  };

  if (isLoading) {
    return (
      <Container>
        <div className="py-16 text-center text-sm text-muted-foreground">
          {t('channels.editPage.loading')}
        </div>
      </Container>
    );
  }

  if (error) {
    return (
      <Container>
        <div className="py-16 text-center text-sm text-destructive">{error}</div>
      </Container>
    );
  }

  const logo = channel ? (platformLogos[channel.platform] ?? 'telegram.svg') : 'telegram.svg';
  const platformLabel = channel ? (getPlatformLabels(t)[channel.platform] ?? channel.platform) : '';

  return (
    <Container className="space-y-5">
      <Toolbar>
        <ToolbarHeading>
          <ToolbarPageTitle text={t('channels.editPage.title')} />
          <ToolbarDescription>{t('channels.editPage.description')}</ToolbarDescription>
        </ToolbarHeading>
        <ToolbarActions>
          <Button asChild variant="outline">
            <Link href={`/channels/${channelId}`}>{t('channels.editPage.backToDetails')}</Link>
          </Button>
        </ToolbarActions>
      </Toolbar>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 lg:gap-7.5">
        {/* ستون اصلی */}
        <div className="xl:col-span-2 space-y-5">
          {/* اطلاعات کانال */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t('channels.editPage.channelInfo')}</CardTitle>
            </CardHeader>
            <CardContent className="p-0 pb-3">
              <Table className="align-middle text-sm text-muted-foreground">
                <TableBody>
                  <TableRow>
                    <TableCell className="py-3 pe-3 min-w-28 text-secondary-foreground font-normal">
                      {t('channels.editPage.logo')}
                    </TableCell>
                    <TableCell className="py-3 text-xs text-muted-foreground min-w-32">
                      {t('channels.editPage.logoHint')}
                    </TableCell>
                    <TableCell className="py-3 text-center">
                      <div className="flex items-center justify-center gap-3">
                        {channel?.logo_url && (
                          <img
                            src={channel.logo_url}
                            alt={channel.channel_name}
                            className="size-12 rounded-full border border-border object-cover"
                          />
                        )}
                       <label className="cursor-pointer">
                         <input
                           type="file"
                            accept="image/*"
                           className="hidden"
                           onChange={(e) => handleLogoUpload(e.target.files?.[0])}
                           disabled={isUploadingLogo}
                          />
                          <Button variant="outline" size="sm" asChild>
                            <span>{isUploadingLogo ? t('channels.editPage.uploading') : t('channels.editPage.changeLogo')}</span>
                          </Button>
                        </label>
                      </div>
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="py-3 text-secondary-foreground font-normal">
                      {t('channels.editPage.channelName')}
                    </TableCell>
                    <TableCell colSpan={2} className="py-2">
                      <Input
                        value={form.channel_name}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, channel_name: e.target.value }))
                        }
                        placeholder={t('channels.editPage.channelName')}
                      />
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="py-3 text-secondary-foreground font-normal">
                      {t('channels.editPage.channelId')}
                    </TableCell>
                    <TableCell colSpan={2} className="py-2">
                      <Input
                        value={form.channel_username}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, channel_username: e.target.value }))
                        }
                        placeholder="@username"
                        dir="ltr"
                      />
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* توکن دسترسی */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t('channels.editPage.accessToken')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="access_token">{t('channels.editPage.accessToken')}</Label>
                <Input
                  id="access_token"
                  type="password"
                  value={form.access_token}
                  placeholder={t('channels.editPage.accessTokenPlaceholder')}
                  dir="ltr"
                  onChange={(e) => setForm((p) => ({ ...p, access_token: e.target.value }))}
                />
              </div>
            </CardContent>
          </Card>

          {/* اطلاعات پلتفرم */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t('channels.editPage.platformInfo')}</CardTitle>
            </CardHeader>
            <CardContent className="p-0 pb-3">
              <Table className="align-middle text-sm">
                <TableBody>
                  <TableRow>
                    <TableCell className="py-3 text-secondary-foreground font-normal min-w-32">
                      {t('channels.editPage.platform')}
                    </TableCell>
                    <TableCell className="py-3">
                      <div className="flex items-center gap-2">
                        <img
                          src={toAbsoluteUrl(`/media/brand-logos/${logo}`)}
                          alt={platformLabel}
                          className="size-5 object-contain"
                        />
                        <span className="text-sm font-medium">{platformLabel}</span>
                      </div>
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="py-3 text-secondary-foreground font-normal">
                      {t('channels.editPage.internalId')}
                    </TableCell>
                    <TableCell className="py-3 text-xs text-muted-foreground" dir="ltr">
                      {channel?.channel_id ?? '—'}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="py-3 text-secondary-foreground font-normal">
                      {t('channels.editPage.connectedDate')}
                    </TableCell>
                    <TableCell className="py-3 text-sm">
                      {formatDate(channel?.connected_at?.toString())}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="py-3 text-secondary-foreground font-normal">
                      {t('channels.editPage.lastSync')}
                    </TableCell>
                    <TableCell className="py-3 text-sm">
                      {formatDate(channel?.last_sync_at?.toString())}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>

        {/* ستون راست */}
        <div className="xl:col-span-1 space-y-5">
          {/* تنظیمات و عملیات */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t('channels.editPage.settings')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="is_active" className="text-sm font-medium">
                    {t('channels.editPage.isActive')}
                  </Label>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {t('channels.editPage.isActiveHint')}
                  </p>
                </div>
                <Switch
                  id="is_active"
                  checked={form.is_active}
                  onCheckedChange={(v) => setForm((p) => ({ ...p, is_active: v }))}
                />
              </div>
              <div className="flex flex-col gap-2 pt-2 border-t border-border">
                <Button onClick={handleSave} disabled={isSaving} className="w-full">
                  {isSaving ? t('channels.editPage.saving') : t('channels.editPage.saveChanges')}
                </Button>
                <Button
                  variant="outline"
                  onClick={handleTest}
                  disabled={isTesting}
                  className="w-full"
                >
                  {isTesting ? t('channels.editPage.testing') : t('channels.editPage.testConnection')}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setShowDeleteDialog(true)}
                  disabled={isDeleting}
                  className="w-full text-destructive hover:text-destructive hover:border-destructive/50"
                >
                  {isDeleting ? t('channels.editPage.disconnecting') : t('channels.editPage.disconnectChannel')}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* نکات مهم و امنیت */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Info className="size-4 text-muted-foreground" />
                {t('channels.editPage.securityNotesTitle')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-sm text-secondary-foreground">
              <p>• {t('channels.editPage.securityNotes.tokenAppliesImmediately')}</p>
              <p>• {t('channels.editPage.securityNotes.testAfterTokenChange')}</p>
              <p>• {t('channels.editPage.securityNotes.inactiveBlocksScheduled')}</p>
              <p className="flex items-start gap-1.5 pt-1 border-t border-border">
                <Shield className="size-3.5 shrink-0 translate-y-0.5 text-muted-foreground" />
                {t('channels.editPage.securityNotes.tokenForPostingOnly')}
              </p>
            </CardContent>
          </Card>

          {/* سوالات متداول */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-semibold">{t('channels.editPage.faqTitle')}</CardTitle>
            </CardHeader>
            <CardContent className="py-3">
              <Accordion type="single" collapsible>
                <AccordionItem value="faq-0">
                  <AccordionTrigger className="text-sm text-start">{t('channels.editPage.faq.changeToken.title')}</AccordionTrigger>
                  <AccordionContent>
                    <span className="text-sm text-muted-foreground">{t('channels.editPage.faq.changeToken.text')}</span>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-1">
                  <AccordionTrigger className="text-sm text-start">{t('channels.editPage.faq.testFails.title')}</AccordionTrigger>
                  <AccordionContent>
                    <span className="text-sm text-muted-foreground">{t('channels.editPage.faq.testFails.text')}</span>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="text-sm text-start">{t('channels.editPage.faq.multipleChannels.title')}</AccordionTrigger>
                  <AccordionContent>
                    <span className="text-sm text-muted-foreground">{t('channels.editPage.faq.multipleChannels.text')}</span>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-3">
                  <AccordionTrigger className="text-sm text-start">{t('channels.editPage.faq.contactSupport.title')}</AccordionTrigger>
                  <AccordionContent>
                    <span className="text-sm text-muted-foreground">{t('channels.editPage.faq.contactSupport.text')}</span>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </CardContent>
          </Card>
        </div>
      </div>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('channels.editPage.disconnectChannel')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('channels.editPage.disconnectConfirm')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('channels.editPage.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
              {t('channels.editPage.disconnect')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Container>
  );
}
