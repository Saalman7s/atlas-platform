'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { Info, LoaderCircleIcon, Trash2 } from 'lucide-react';
import { RiErrorWarningFill } from '@remixicon/react';
import { toast } from 'sonner';
import { api } from '@/lib/axios';
import type { Workspace } from '@/types';
import { useWorkspaceStore } from '@/store/workspaceStore';
import { ImageInput, type ImageInputFile } from '@/components/image-input';
import { Alert, AlertIcon, AlertTitle } from '@/components/ui/alert';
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
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

// Built inside the component (see buildWorkspaceSchema call below) so the
// messages follow the active language — a module-scope schema would bind
// t() once at import time and never update after i18n.changeLanguage().
const buildWorkspaceSchema = (t: TFunction) =>
  z.object({
    name: z
      .string()
      .min(2, { message: t('workspace.createContent.validation.nameMin') })
      .max(100, { message: t('workspace.createContent.validation.nameMax') }),
    type: z.enum(['personal', 'team', 'organization'], {
      required_error: t('workspace.createContent.validation.typeRequired'),
    }),
    description: z
      .string()
      .max(500, { message: t('workspace.createContent.validation.descriptionMax') })
      .optional(),
  });

type WorkspaceSchemaType = z.infer<ReturnType<typeof buildWorkspaceSchema>>;

const getWorkspaceTypeLabels = (t: TFunction): Record<WorkspaceSchemaType['type'], string> => ({
  personal: t('workspace.shared.types.personal'),
  team: t('workspace.shared.types.team'),
  organization: t('workspace.shared.types.organization'),
});

interface EditWorkspaceContentProps {
  workspaceId: string;
}

export function EditWorkspaceContent({ workspaceId }: EditWorkspaceContentProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [logo, setLogo] = useState<ImageInputFile[]>([]);
  const fetchWorkspaces = useWorkspaceStore((state) => state.fetchWorkspaces);
  const workspaceTypeLabels = getWorkspaceTypeLabels(t);
  const getErrorMessage = (err: unknown, fallback: string) => {
    const detail = (err as any)?.response?.data?.detail ?? (err as any)?.message;

    if (typeof detail === 'string') {
      return detail;
    }

    if (Array.isArray(detail)) {
      const messages = detail
        .map((item) => {
          if (typeof item === 'string') return item;
          if (item?.msg && typeof item.msg === 'string') return item.msg;
          return null;
        })
        .filter(Boolean);

      if (messages.length > 0) {
        return messages.join(t('workspace.editContent.listSeparator'));
      }
    }

    if (detail && typeof detail === 'object') {
      if ((detail as any).msg && typeof (detail as any).msg === 'string') {
        return (detail as any).msg;
      }
      try {
        return JSON.stringify(detail);
      } catch {
        return fallback;
      }
    }

    return fallback;
  };

  const form = useForm<WorkspaceSchemaType>({
    resolver: zodResolver(buildWorkspaceSchema(t)),
    defaultValues: {
      name: '',
      type: 'personal',
      description: '',
    },
  });

  useEffect(() => {
    const loadWorkspace = async () => {
      setIsLoading(true);
      setError(null);

      if (!workspaceId) {
        setError(t('workspace.editContent.invalidWorkspaceId'));
        setIsLoading(false);
        return;
      }

      try {
        const { data } = await api.get<Workspace>(
          `/api/v1/workspaces/${workspaceId}`,
        );
        form.reset({
          name: data.name ?? '',
          type: data.type ?? 'personal',
          description: data.description ?? '',
        });
        if (data.logo_url) {
          setLogo([{ dataURL: data.logo_url }]);
        } else {
          setLogo([]);
        }
      } catch (err: any) {
        const message = getErrorMessage(
          err,
          t('workspace.editContent.fetchError'),
        );
        setError(message);
      } finally {
        setIsLoading(false);
      }
    };

    loadWorkspace();
  }, [workspaceId, form, t]);

  const onSubmit = async (values: WorkspaceSchemaType) => {
    setIsProcessing(true);
    setError(null);

    try {
      const payload = {
        name: values.name.trim(),
        description: values.description?.trim() || null,
      };
      await api.put(`/api/v1/workspaces/${workspaceId}`, payload);

      const logoFile = logo?.[0]?.file;
      if (logoFile) {
        const formData = new FormData();
        formData.append('file', logoFile);
        await api.post(`/api/v1/workspaces/${workspaceId}/logo`, formData);
      }

      await fetchWorkspaces({ force: true });
      toast.success(t('workspace.editContent.updateSuccess'));
      router.push('/workspace/all');
    } catch (err: any) {
      const message = getErrorMessage(err, t('workspace.editContent.updateError'));
      setError(message);
      toast.error(message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    setShowDeleteDialog(false);
    try {
      await api.delete(`/api/v1/workspaces/${workspaceId}`);
      await fetchWorkspaces({ force: true });
      toast.success(t('workspace.editContent.deleteSuccess'));
      router.push('/workspace/all');
    } catch (err: any) {
      const message = getErrorMessage(err, t('workspace.editContent.deleteError'));
      toast.error(message);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 lg:gap-7.5">
      {/* ستون اصلی */}
      <div className="xl:col-span-2 space-y-5">
      <Card>
      <CardHeader>
        <div className="space-y-1">
          <CardTitle>{t('workspace.editContent.cardTitle')}</CardTitle>
          <CardDescription>
            {t('workspace.editContent.cardDescription')}
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="grid gap-6 lg:gap-7.5">
        {error && (
          <Alert variant="destructive">
            <AlertIcon>
              <RiErrorWarningFill />
            </AlertIcon>
            <AlertTitle>{error}</AlertTitle>
          </Alert>
        )}

        {isLoading ? (
          <div className="py-8 text-center text-sm text-secondary-foreground">
            {t('workspace.editContent.loading')}
          </div>
        ) : error ? (
          <div className="py-8 text-center text-sm text-secondary-foreground">
            {t('workspace.editContent.cannotShowForm')}
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-6">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('workspace.generalPage.nameLabel')}</FormLabel>
                    <FormControl>
                      <Input placeholder={t('workspace.editContent.namePlaceholder')} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('workspace.createContent.typeLabel')}</FormLabel>
                    <FormControl>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger disabled>
                          <SelectValue placeholder={t('workspace.editContent.typePlaceholder')} />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(workspaceTypeLabels).map(
                            ([value, label]) => (
                              <SelectItem key={value} value={value}>
                                {label}
                              </SelectItem>
                            ),
                          )}
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <FormDescription>
                      {t('workspace.editContent.typeChangeDisabled')}
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('workspace.generalPage.descriptionLabel')}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={t('workspace.editContent.descriptionPlaceholder')}
                      rows={4}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                  </FormItem>
                )}
              />

              <FormItem>
                <FormLabel>{t('workspace.editContent.logoLabel')}</FormLabel>
                <FormControl>
                  <ImageInput
                    value={logo}
                    onChange={(files) => setLogo(files)}
                    acceptType={['jpg', 'jpeg', 'png']}
                  >
                    {({ fileList, onImageUpload, onImageRemove }) => (
                      <div className="flex flex-wrap items-center gap-4">
                        <div
                          className="size-16 rounded-xl border border-dashed border-border flex items-center justify-center overflow-hidden bg-muted/30"
                          role="button"
                          tabIndex={0}
                          onClick={onImageUpload}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter') onImageUpload();
                          }}
                        >
                          {fileList.length > 0 ? (
                            <img
                              src={fileList[0].dataURL}
                              alt="workspace logo"
                              className="size-full object-cover"
                            />
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              {t('workspace.editContent.logoLabel')}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            onClick={onImageUpload}
                          >
                            {t('workspace.editContent.selectImage')}
                          </Button>
                          {fileList.length > 0 && (
                            <Button
                              type="button"
                              variant="ghost"
                              onClick={() => onImageRemove(0)}
                            >
                              {t('workspace.editContent.removeImage')}
                            </Button>
                          )}
                        </div>
                      </div>
                    )}
                  </ImageInput>
                </FormControl>
                <FormDescription>
                  {t('workspace.editContent.logoFormatHint')}
                </FormDescription>
              </FormItem>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.push('/workspace/all')}
                >
                  {t('common.buttons.cancel')}
                </Button>
                <Button type="submit" disabled={isProcessing}>
                  {isProcessing && (
                    <LoaderCircleIcon className="size-4 animate-spin me-2" />
                  )}
                  {t('workspace.editContent.saveButton')}
                </Button>
              </div>

              <div className="pt-6 mt-6 border-t border-destructive/20">
                <div className="space-y-3">
                  <div>
                    <h4 className="text-sm font-semibold text-destructive">{t('workspace.editContent.dangerZoneTitle')}</h4>
                    <p className="text-xs text-muted-foreground mt-1">
                      {t('workspace.editContent.dangerZoneDescription')}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => setShowDeleteDialog(true)}
                    disabled={isDeleting}
                    className="w-full"
                  >
                    {isDeleting ? (
                      <LoaderCircleIcon className="size-4 animate-spin" />
                    ) : (
                      <Trash2 className="size-4" />
                    )}
                    {isDeleting ? t('workspace.editContent.deleting') : t('workspace.editContent.deleteWorkspace')}
                  </Button>
                </div>
              </div>
            </form>
          </Form>
        )}
      </CardContent>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('workspace.editContent.deleteWorkspace')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('workspace.editContent.deleteDialogDescription')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.buttons.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
              {t('workspace.editContent.deleteWorkspace')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      </Card>
      </div>

      {/* ستون جانبی */}
      <div className="xl:col-span-1 space-y-5">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <Info className="size-4 text-muted-foreground" />
              {t('workspace.editContent.sidebar.guideTitle')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm text-secondary-foreground">
            <p>• {t('workspace.editContent.sidebar.guide1')}</p>
            <p>• {t('workspace.editContent.sidebar.guide2')}</p>
            <p>• {t('workspace.editContent.sidebar.guide3')}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-semibold">{t('workspace.editContent.sidebar.faqTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="py-3">
            <Accordion type="single" collapsible>
              <AccordionItem value="faq-0">
                <AccordionTrigger className="text-sm text-start">{t('workspace.editContent.sidebar.faq0.question')}</AccordionTrigger>
                <AccordionContent>
                  <span className="text-sm text-muted-foreground">{t('workspace.editContent.sidebar.faq0.answer')}</span>
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="faq-1">
                <AccordionTrigger className="text-sm text-start">{t('workspace.editContent.sidebar.faq1.question')}</AccordionTrigger>
                <AccordionContent>
                  <span className="text-sm text-muted-foreground">{t('workspace.editContent.sidebar.faq1.answer')}</span>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
