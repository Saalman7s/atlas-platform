'use client';

import { Fragment, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { Info, LoaderCircleIcon, SquarePen } from 'lucide-react';
import { RiErrorWarningFill } from '@remixicon/react';
import { toast } from 'sonner';
import { api } from '@/lib/axios';
import type { Workspace } from '@/types';
import { useWorkspaceStore } from '@/store/workspaceStore';
import { Alert, AlertIcon, AlertTitle } from '@/components/ui/alert';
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
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { cn } from '@/lib/utils';

// A module-scope zod schema can't call t() reactively (it would be bound to
// whatever language was active at import time), so this builds the schema
// inside the component instead, where useTranslation()'s t is available.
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

const getWorkspaceTypeDescriptions = (t: TFunction): Record<WorkspaceSchemaType['type'], string> => ({
  personal: t('workspace.createContent.typeDescriptions.personal'),
  team: t('workspace.createContent.typeDescriptions.team'),
  organization: t('workspace.createContent.typeDescriptions.organization'),
});

const workspaceTypeIcons: Record<WorkspaceSchemaType['type'], string> = {
  personal: '👤',
  team: '👥',
  organization: '🏢',
};

const getFaqItems = (t: TFunction) => [
  {
    title: t('workspace.createContent.faq.q1.title'),
    text: t('workspace.createContent.faq.q1.text'),
  },
  {
    title: t('workspace.createContent.faq.q2.title'),
    text: t('workspace.createContent.faq.q2.text'),
  },
  {
    title: t('workspace.createContent.faq.q3.title'),
    text: t('workspace.createContent.faq.q3.text'),
  },
  {
    title: t('workspace.createContent.faq.q4.title'),
    text: t('workspace.createContent.faq.q4.text'),
  },
];

export function CreateWorkspaceContent() {
  const { t } = useTranslation();
  const router = useRouter();
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const setActiveWorkspace = useWorkspaceStore((state) => state.setActiveWorkspace);
  const fetchWorkspaces = useWorkspaceStore((state) => state.fetchWorkspaces);

  const workspaceTypeLabels = getWorkspaceTypeLabels(t);
  const workspaceTypeDescriptions = getWorkspaceTypeDescriptions(t);
  const faqItems = getFaqItems(t);

  const form = useForm<WorkspaceSchemaType>({
    resolver: zodResolver(buildWorkspaceSchema(t)),
    defaultValues: {
      name: '',
      type: 'personal',
      description: '',
    },
  });

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      toast.error(t('workspace.createContent.logoTooLarge'));
      return;
    }

    setLogoFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => {
      setLogoPreview(ev.target?.result as string);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const onSubmit = async (values: WorkspaceSchemaType) => {
    setIsProcessing(true);
    setError(null);

    try {
      const payload = {
        name: values.name.trim(),
        type: values.type,
        description: values.description?.trim() || undefined,
      };
      const { data } = await api.post<Workspace>('/api/v1/workspaces/', payload);

      if (logoFile) {
        const formData = new FormData();
        formData.append('file', logoFile);
        await api.post(`/api/v1/workspaces/${data.id}/logo`, formData);
      }

      setActiveWorkspace(data.id);
      await fetchWorkspaces({ force: true });
      toast.success(t('workspace.createContent.createSuccess'));
      router.push(`/workspace/billing/plans?workspace_type=${values.type}`);
    } catch (err: any) {
      const message = err?.response?.data?.detail || t('workspace.createContent.createError');
      setError(message);
      toast.error(message);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 lg:gap-7.5">
      {/* ستون اصلی */}
      <div className="xl:col-span-2 space-y-5">
        <Card>
          <CardHeader>
            <div className="space-y-1">
              <CardTitle>{t('workspace.createContent.cardTitle')}</CardTitle>
              <CardDescription>
                {t('workspace.createContent.cardDescription')}
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {error && (
              <Alert variant="destructive" className="mb-6">
                <AlertIcon>
                  <RiErrorWarningFill />
                </AlertIcon>
                <AlertTitle>{error}</AlertTitle>
              </Alert>
            )}

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-6">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleLogoChange}
                />

                {/* لوگو */}
                <div className="space-y-2">
                  <Label>{t('workspace.createContent.logoLabel')}</Label>
                  <div className="flex items-center gap-4">
                    <div
                      className="size-20 rounded-lg border-2 border-dashed border-border hover:border-primary transition-colors cursor-pointer flex items-center justify-center overflow-hidden bg-muted/30 relative group"
                      onClick={() => fileInputRef.current?.click()}
                      title={t('workspace.createContent.logoClickHint')}
                    >
                      {logoPreview ? (
                        <>
                          <img src={logoPreview} alt="logo" className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <SquarePen size={18} className="text-white" />
                          </div>
                        </>
                      ) : (
                        <span className="text-3xl text-muted-foreground">+</span>
                      )}
                    </div>
                    <div className="flex-1 text-sm text-muted-foreground">
                      <p>{t('workspace.createContent.logoClickHint')}</p>
                      <p className="text-xs">{t('workspace.createContent.logoMaxSize')}</p>
                    </div>
                  </div>
                </div>

                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('workspace.generalPage.nameLabel')}</FormLabel>
                      <FormControl>
                        <Input placeholder={t('workspace.createContent.namePlaceholder')} {...field} />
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
                        <RadioGroup
                          value={field.value}
                          onValueChange={field.onChange}
                          className="grid grid-cols-1 gap-3"
                        >
                          {(['personal', 'team', 'organization'] as const).map((type) => (
                            <label
                              key={type}
                              className={cn(
                                'flex items-start gap-3 p-4 rounded-lg border-2 cursor-pointer transition-all',
                                field.value === type
                                  ? 'border-primary bg-primary/5'
                                  : 'border-border hover:border-primary/50'
                              )}
                            >
                              <RadioGroupItem value={type} className="mt-1" />
                              <div className="flex-1 space-y-1">
                                <div className="flex items-center gap-2">
                                  <span className="text-2xl">{workspaceTypeIcons[type]}</span>
                                  <span className="font-semibold text-foreground">
                                    {workspaceTypeLabels[type]}
                                  </span>
                                </div>
                                <p className="text-sm text-muted-foreground leading-relaxed">
                                  {workspaceTypeDescriptions[type]}
                                </p>
                              </div>
                            </label>
                          ))}
                        </RadioGroup>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('workspace.createContent.descriptionLabel')}</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder={t('workspace.createContent.descriptionPlaceholder')}
                          rows={3}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button type="submit" disabled={isProcessing} className="w-full">
                  {isProcessing && <LoaderCircleIcon className="size-4 animate-spin me-2" />}
                  {t('workspace.createContent.submitButton')}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>

      {/* ستون راهنما */}
      <div className="xl:col-span-1 space-y-5">
        {/* راهنما */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-semibold">{t('workspace.createContent.sidebar.guideTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>• {t('workspace.createContent.sidebar.guide1')}</p>
            <p>• {t('workspace.createContent.sidebar.guide2')}</p>
            <p>• {t('workspace.createContent.sidebar.guide3')}</p>
          </CardContent>
        </Card>

        {/* انواع محیط کاری */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-semibold">{t('workspace.createContent.sidebar.typesTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="space-y-1">
              <p className="font-medium text-foreground">{t('workspace.shared.types.personal')}</p>
              <p className="text-muted-foreground">{t('workspace.createContent.typeShortDescriptions.personal')}</p>
            </div>
            <div className="space-y-1">
              <p className="font-medium text-foreground">{t('workspace.shared.types.team')}</p>
              <p className="text-muted-foreground">{t('workspace.createContent.typeShortDescriptions.team')}</p>
            </div>
            <div className="space-y-1">
              <p className="font-medium text-foreground">{t('workspace.shared.types.organization')}</p>
              <p className="text-muted-foreground">{t('workspace.createContent.typeShortDescriptions.organization')}</p>
            </div>
          </CardContent>
        </Card>

        {/* سوالات متداول */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-semibold">{t('workspace.createContent.sidebar.faqTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="py-3">
            <Accordion type="single" collapsible>
              {faqItems.map((item, idx) => (
                <AccordionItem key={idx} value={`faq-${idx}`}>
                  <AccordionTrigger className="text-sm text-start">
                    {item.title}
                  </AccordionTrigger>
                  <AccordionContent>
                    <span className="text-sm text-muted-foreground">{item.text}</span>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
