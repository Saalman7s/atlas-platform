'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft, Building2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { buildWorkspaceSchema, getWorkspaceTypes, type WorkspaceForm } from './onboarding-wizard-shared';

export interface StepWorkspaceProps {
  onNext: () => void;
}

export function StepWorkspace({ onNext }: StepWorkspaceProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const WORKSPACE_TYPES = getWorkspaceTypes(t);

  const form = useForm<WorkspaceForm>({
    resolver: zodResolver(buildWorkspaceSchema(t)),
    defaultValues: { name: '', type: 'personal', description: '' },
  });

  const onSubmit = async (values: WorkspaceForm) => {
    setLoading(true);
    try {
      // ذخیره اطلاعات workspace در localStorage
      localStorage.setItem('onboarding_workspace_name', values.name.trim());
      localStorage.setItem('onboarding_workspace_type', values.type);
      localStorage.setItem('onboarding_workspace_description', values.description?.trim() || '');

      // redirect به صفحه انتخاب پلن
      router.push(`/workspace/billing/plans?type=${values.type}&onboarding=1`);
    } catch (e: any) {
      toast.error(t('welcome.stepWorkspace.saveError'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <div className="size-10 rounded-xl bg-primary/10 flex items-center justify-center">
          <Building2 className="size-5 text-primary" />
        </div>
        <div>
          <h3 className="font-semibold text-mono">{t('welcome.stepWorkspace.title')}</h3>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {t('welcome.stepWorkspace.description')}
          </p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {/* انتخاب نوع محیط کاری */}
          <FormField
            control={form.control}
            name="type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('welcome.stepWorkspace.typeLabel')}</FormLabel>
                <FormControl>
                  <RadioGroup
                    value={field.value}
                    onValueChange={field.onChange}
                    className="grid gap-3"
                  >
                    {WORKSPACE_TYPES.map((type) => (
                      <label
                        key={type.value}
                        className={cn(
                          'relative flex items-start gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all',
                          field.value === type.value
                            ? 'border-primary bg-primary/5'
                            : 'border-border hover:border-primary/50 hover:bg-accent/50'
                        )}
                      >
                        <RadioGroupItem value={type.value} className="mt-0.5" />
                        <div className="flex-1 space-y-1.5">
                          <div className="flex items-center gap-2">
                            <span className="text-xl">{type.icon}</span>
                            <span className="font-semibold text-sm">{type.label}</span>
                          </div>
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            {type.description}
                          </p>
                          <ul className="text-[11px] text-muted-foreground space-y-0.5 mt-2">
                            {type.features.map((feature, idx) => (
                              <li key={idx} className="flex items-start gap-1.5">
                                <span className="text-primary mt-0.5">•</span>
                                <span>{feature}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </label>
                    ))}
                  </RadioGroup>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* نام محیط کاری */}
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('welcome.stepWorkspace.nameLabel')}</FormLabel>
                <FormControl>
                  <Input placeholder={t('welcome.stepWorkspace.namePlaceholder')} {...field} />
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
                <FormLabel className="text-xs">{t('welcome.stepWorkspace.descriptionLabel')}</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder={t('welcome.stepWorkspace.descriptionPlaceholder')}
                    rows={2}
                    className="resize-none"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button type="submit" className="w-full gap-2" disabled={loading}>
            {loading ? (
              <span className="size-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
            ) : (
              <ChevronLeft className="size-4" />
            )}
            {t('welcome.stepWorkspace.continueButton')}
          </Button>
        </form>
      </Form>
    </div>
  );
}
