'use client';

import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useAccessStore } from '@/store/accessStore';
import type { SubscriptionPlan } from '@/types';
import { zodResolver } from '@hookform/resolvers/zod';
import { RiErrorWarningFill } from '@remixicon/react';
import {
  LoaderCircleIcon,
  Pencil,
  ToggleLeft,
  ToggleRight,
  Trash2,
} from 'lucide-react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { api } from '@/lib/axios';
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
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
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
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';

function buildPlanSchema(t: TFunction) {
  return z.object({
    name: z.string().min(2, t('admin.plans.validation.nameMin')).max(50),
    slug: z.string().max(50).optional(),
    workspace_type: z.enum(['personal', 'team', 'organization']),
    tier: z.enum(['free', 'basic', 'growth', 'pro']),
    price_monthly: z.coerce.number().min(0),
    price_yearly: z.coerce.number().min(0),
    max_users: z.coerce.number().min(1),
    max_channels: z.coerce.number().min(1),
    max_scheduled_posts: z.coerce.number().min(1),
    max_file_size: z.coerce.number().min(1024 * 1024, t('admin.plans.validation.minOneMb')),
    max_total_upload_per_post: z.coerce.number().min(1024 * 1024, t('admin.plans.validation.minOneMb')),
    max_avatar_size: z.coerce.number().min(1024 * 1024, t('admin.plans.validation.minOneMb')),
    max_logo_size: z.coerce.number().min(1024 * 1024, t('admin.plans.validation.minOneMb')),
    max_channel_image_size: z.coerce.number().min(1024 * 1024, t('admin.plans.validation.minOneMb')),
    features_json: z.string().optional(),
    is_active: z.boolean(),
    yearly_enabled: z.boolean(),
  });
}

type PlanFormValues = z.infer<ReturnType<typeof buildPlanSchema>>;
// zod 4 splits a schema's input type (pre-coercion, e.g. `unknown` for
// z.coerce.number()) from its output type (post-coercion, e.g. `number`).
// react-hook-form's resolver operates on the input type while onSubmit
// receives the output type, so useForm needs both — see AGENTS.md "react-hook-form + zod Resolver Typing".
type PlanFormInput = z.input<ReturnType<typeof buildPlanSchema>>;

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('fa-IR').format(value);

function getWorkspaceTypeLabels(t: TFunction): Record<string, string> {
  return {
    personal: t('admin.plans.workspaceTypes.personal'),
    team: t('admin.plans.workspaceTypes.team'),
    organization: t('admin.plans.workspaceTypes.organization'),
  };
}

function getTierLabels(t: TFunction): Record<string, string> {
  return {
    free: t('admin.plans.tiers.free'),
    basic: t('admin.plans.tiers.basic'),
    growth: t('admin.plans.tiers.growth'),
    pro: t('admin.plans.tiers.pro'),
  };
}

const defaultValues: PlanFormValues = {
  name: '',
  slug: '',
  workspace_type: 'personal',
  tier: 'basic',
  price_monthly: 0,
  price_yearly: 0,
  max_users: 1,
  max_channels: 3,
  max_scheduled_posts: 10,
  max_file_size: 10 * 1024 * 1024,  // 10MB
  max_total_upload_per_post: 50 * 1024 * 1024,  // 50MB
  max_avatar_size: 2 * 1024 * 1024,  // 2MB
  max_logo_size: 5 * 1024 * 1024,  // 5MB
  max_channel_image_size: 5 * 1024 * 1024,  // 5MB
  features_json: '',
  is_active: true,
  yearly_enabled: true,
};

function PlanFormFields({
  form,
}: {
  form: UseFormReturn<PlanFormInput, any, PlanFormValues>;
}) {
  const { t } = useTranslation();
  return (
    <div className="grid gap-5">
      <div className="grid gap-5 lg:grid-cols-2">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('admin.plans.fields.name.label')}</FormLabel>
              <FormControl>
                <Input placeholder={t('admin.plans.fields.name.placeholder')} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="slug"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('admin.plans.fields.slug.label')}</FormLabel>
              <FormControl>
                <Input placeholder="basic-personal" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <FormField
          control={form.control}
          name="workspace_type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('admin.plans.fields.workspaceType')}</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="personal">{t('admin.plans.workspaceTypes.personal')}</SelectItem>
                  <SelectItem value="team">{t('admin.plans.workspaceTypes.team')}</SelectItem>
                  <SelectItem value="organization">{t('admin.plans.workspaceTypes.organization')}</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="tier"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('admin.plans.fields.tier')}</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="free">{t('admin.plans.tiers.free')}</SelectItem>
                  <SelectItem value="basic">{t('admin.plans.tiers.basic')}</SelectItem>
                  <SelectItem value="growth">{t('admin.plans.tiers.growth')}</SelectItem>
                  <SelectItem value="pro">{t('admin.plans.tiers.pro')}</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <FormField
          control={form.control}
          name="price_monthly"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('admin.plans.fields.priceMonthly')}</FormLabel>
              <FormControl>
                <Input type="number" min={0} {...field} value={field.value as number} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="price_yearly"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('admin.plans.fields.priceYearly')}</FormLabel>
              <FormControl>
                <Input type="number" min={0} {...field} value={field.value as number} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <FormField
          control={form.control}
          name="max_users"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('admin.plans.fields.maxUsers')}</FormLabel>
              <FormControl>
                <Input type="number" min={1} {...field} value={field.value as number} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="max_channels"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('admin.plans.fields.maxChannels')}</FormLabel>
              <FormControl>
                <Input type="number" min={1} {...field} value={field.value as number} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="max_scheduled_posts"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('admin.plans.fields.maxScheduledPosts')}</FormLabel>
              <FormControl>
                <Input type="number" min={1} {...field} value={field.value as number} />
              </FormControl>
              <FormMessage />
            </FormItem>
         )}
       />
     </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <FormField
          control={form.control}
          name="max_file_size"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('admin.plans.fields.maxFileSize')}</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  min={1024 * 1024}
                  step={1024 * 1024}
                  placeholder={t('admin.plans.fields.maxFileSizePlaceholder')}
                  {...field}
                  value={field.value as number}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="max_total_upload_per_post"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('admin.plans.fields.maxTotalUploadPerPost')}</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  min={1024 * 1024}
                  step={1024 * 1024}
                  placeholder={t('admin.plans.fields.maxTotalUploadPerPostPlaceholder')}
                  {...field}
                  value={field.value as number}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <FormField
          control={form.control}
          name="max_avatar_size"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('admin.plans.fields.maxAvatarSize')}</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  min={1024 * 1024}
                  step={1024 * 1024}
                  placeholder={t('admin.plans.fields.maxAvatarSizePlaceholder')}
                  {...field}
                  value={field.value as number}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="max_logo_size"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('admin.plans.fields.maxLogoSize')}</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  min={1024 * 1024}
                  step={1024 * 1024}
                  placeholder={t('admin.plans.fields.maxLogoSizePlaceholder')}
                  {...field}
                  value={field.value as number}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="max_channel_image_size"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('admin.plans.fields.maxChannelImageSize')}</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  min={1024 * 1024}
                  step={1024 * 1024}
                  placeholder={t('admin.plans.fields.maxChannelImageSizePlaceholder')}
                  {...field}
                  value={field.value as number}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      <FormField
        control={form.control}
        name="features_json"
        render={({ field }) => (
          <FormItem>
            <FormLabel>{t('admin.plans.fields.featuresJson')}</FormLabel>
            <FormControl>
              <Textarea
                rows={3}
                placeholder='{"analytics": true, "api_access": false}'
                {...field}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <div className="grid gap-3 lg:grid-cols-2">
        <FormField
          control={form.control}
          name="is_active"
          render={({ field }) => (
            <FormItem className="flex items-center justify-between rounded-lg border border-border px-4 py-3">
              <div className="space-y-0.5">
                <FormLabel>{t('admin.plans.fields.isActive.label')}</FormLabel>
                <div className="text-xs text-muted-foreground">
                  {t('admin.plans.fields.isActive.hint')}
                </div>
              </div>
              <FormControl>
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="yearly_enabled"
          render={({ field }) => (
            <FormItem className="flex items-center justify-between rounded-lg border border-border px-4 py-3">
              <div className="space-y-0.5">
                <FormLabel>{t('admin.plans.fields.yearlyEnabled.label')}</FormLabel>
                <div className="text-xs text-muted-foreground">
                  {t('admin.plans.fields.yearlyEnabled.hint')}
                </div>
              </div>
              <FormControl>
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
            </FormItem>
          )}
        />
      </div>
    </div>
  );
}

export function PlansContent() {
  const { t } = useTranslation();
  const permissions = useAccessStore((state) => state.permissions);
  const fetchAccess = useAccessStore((state) => state.fetchAccess);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  const canRead = permissions.includes('plans.read');
  const canCreate = permissions.includes('plans.create');
  const canUpdate = permissions.includes('plans.update');
  const canArchive = permissions.includes('plans.archive');

  useEffect(() => {
    fetchAccess();
  }, [fetchAccess]);

  const createForm = useForm<PlanFormInput, any, PlanFormValues>({
    resolver: zodResolver(buildPlanSchema(t)),
    defaultValues,
  });

  const editForm = useForm<PlanFormInput, any, PlanFormValues>({
    resolver: zodResolver(buildPlanSchema(t)),
    defaultValues,
  });

  const fetchPlans = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const { data } = await api.get<SubscriptionPlan[]>(
        '/api/v1/subscriptions/plans',
        { params: { active_only: false } },
      );
      setPlans(data);
    } catch (err: any) {
      setError(err?.response?.data?.detail || t('admin.plans.fetchError'));
    } finally {
      setIsLoading(false);
    }
  }, [t]);

  useEffect(() => {
    if (canRead) fetchPlans();
  }, [canRead, fetchPlans]);

  const parseFeatures = (
    json?: string,
  ): Record<string, unknown> | undefined => {
    if (!json?.trim()) return undefined;
    return JSON.parse(json);
  };

  const handleCreate = async (values: PlanFormValues) => {
    setIsSubmitting(true);
    setError(null);
    try {
      let features: Record<string, unknown> | undefined;
      if (values.features_json?.trim()) {
        try {
          features = parseFeatures(values.features_json);
        } catch {
          createForm.setError('features_json', {
            type: 'manual',
            message: t('admin.plans.invalidJson'),
          });
          return;
        }
      }
      await api.post('/api/v1/subscriptions/plans', {
        name: values.name.trim(),
        slug: values.slug?.trim(),
        workspace_type: values.workspace_type,
        tier: values.tier,
        price_monthly: values.price_monthly,
        price_yearly: values.price_yearly,
        max_users: values.max_users,
        max_channels: values.max_channels,
        max_scheduled_posts: values.max_scheduled_posts,
        max_file_size: values.max_file_size,
        max_total_upload_per_post: values.max_total_upload_per_post,
        max_avatar_size: values.max_avatar_size,
        max_logo_size: values.max_logo_size,
        max_channel_image_size: values.max_channel_image_size,
        features,
        is_active: values.is_active,
        yearly_enabled: values.yearly_enabled,
      });
      toast.success(t('admin.plans.createSuccess'));
      createForm.reset(defaultValues);
      fetchPlans();
    } catch (err: any) {
      const msg = err?.response?.data?.detail || t('admin.plans.createError');
      setError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEdit = (plan: SubscriptionPlan) => {
    setEditingPlan(plan);
    editForm.reset({
      name: plan.name,
      slug: plan.slug,
      workspace_type: plan.workspace_type,
      tier: plan.tier,
      price_monthly: Number(plan.price_monthly),
      price_yearly: Number(plan.price_yearly),
      max_users: plan.max_users,
      max_channels: plan.max_channels,
      max_scheduled_posts: plan.max_scheduled_posts,
      max_file_size: plan.max_file_size || 10 * 1024 * 1024,
      max_total_upload_per_post: plan.max_total_upload_per_post || 50 * 1024 * 1024,
      max_avatar_size: plan.max_avatar_size || 2 * 1024 * 1024,
      max_logo_size: plan.max_logo_size || 5 * 1024 * 1024,
      max_channel_image_size: plan.max_channel_image_size || 5 * 1024 * 1024,
      features_json: plan.features
        ? JSON.stringify(plan.features, null, 2)
        : '',
      is_active: plan.is_active,
      yearly_enabled: plan.yearly_enabled,
    });
    setEditOpen(true);
  };

  const handleEdit = async (values: PlanFormValues) => {
    if (!editingPlan) return;
    setIsSubmitting(true);
    try {
      let features: Record<string, unknown> | undefined;
      if (values.features_json?.trim()) {
        try {
          features = parseFeatures(values.features_json);
        } catch {
          editForm.setError('features_json', {
            type: 'manual',
            message: t('admin.plans.invalidJson'),
          });
          return;
        }
      }
      await api.put(`/api/v1/subscriptions/plans/${editingPlan.id}`, {
        name: values.name.trim(),
        slug: values.slug?.trim(),
        workspace_type: values.workspace_type,
        tier: values.tier,
        price_monthly: values.price_monthly,
        price_yearly: values.price_yearly,
        max_users: values.max_users,
        max_channels: values.max_channels,
        max_scheduled_posts: values.max_scheduled_posts,
        max_file_size: values.max_file_size,
        max_total_upload_per_post: values.max_total_upload_per_post,
        max_avatar_size: values.max_avatar_size,
        max_logo_size: values.max_logo_size,
        max_channel_image_size: values.max_channel_image_size,
        features,
        is_active: values.is_active,
        yearly_enabled: values.yearly_enabled,
      });
      toast.success(t('admin.plans.editSuccess'));
      setEditOpen(false);
      fetchPlans();
    } catch (err: any) {
      const msg = err?.response?.data?.detail || t('admin.plans.editError');
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleActive = async (plan: SubscriptionPlan) => {
    try {
      await api.put(`/api/v1/subscriptions/plans/${plan.id}`, {
        is_active: !plan.is_active,
      });
      toast.success(t('admin.plans.statusUpdated'));
      fetchPlans();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || t('admin.plans.updateError'));
    }
  };

  const handleToggleYearly = async (plan: SubscriptionPlan) => {
    try {
      await api.put(`/api/v1/subscriptions/plans/${plan.id}`, {
        yearly_enabled: !plan.yearly_enabled,
      });
      toast.success(t('admin.plans.yearlyStatusUpdated'));
      fetchPlans();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || t('admin.plans.updateError'));
    }
  };

  const handleArchive = async (planId: string) => {
    try {
      await api.delete(`/api/v1/subscriptions/plans/${planId}`);
      toast.success(t('admin.plans.archiveSuccess'));
      fetchPlans();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || t('admin.plans.archiveError'));
    }
  };

  if (!canRead) {
    return (
      <Alert variant="destructive">
        <AlertIcon>
          <RiErrorWarningFill />
        </AlertIcon>
        <AlertTitle>{t('admin.plans.noViewAccess')}</AlertTitle>
      </Alert>
    );
  }

  return (
    <div className="grid gap-6 lg:gap-7.5">
      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t('admin.plans.editDialogTitle', { name: editingPlan?.name })}</DialogTitle>
          </DialogHeader>
          <Form {...editForm}>
            <form
              onSubmit={editForm.handleSubmit(handleEdit)}
              className="grid gap-5 pt-2"
            >
              <PlanFormFields form={editForm} />
              <div className="flex justify-end gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditOpen(false)}
                >
                  {t('admin.plans.cancel')}
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting && (
                    <LoaderCircleIcon className="size-4 animate-spin me-2" />
                  )}
                  {t('admin.plans.saveChanges')}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Plans Table */}
      <Card>
        <CardHeader>
          <CardTitle>{t('admin.plans.listTitle')}</CardTitle>
          <CardDescription>
            {t('admin.plans.listDescription')}
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <LoaderCircleIcon className="size-6 animate-spin text-muted-foreground" />
            </div>
          ) : error ? (
            <div className="p-6">
              <Alert variant="destructive">
                <AlertIcon>
                  <RiErrorWarningFill />
                </AlertIcon>
                <AlertTitle>{error}</AlertTitle>
              </Alert>
            </div>
          ) : plans.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              {t('admin.plans.noPlans')}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('admin.plans.table.name')}</TableHead>
                  <TableHead>{t('admin.plans.table.typeAndTier')}</TableHead>
                  <TableHead>{t('admin.plans.table.monthlyPrice')}</TableHead>
                  <TableHead>{t('admin.plans.table.yearlyPrice')}</TableHead>
                  <TableHead>{t('admin.plans.table.limits')}</TableHead>
                  <TableHead>{t('admin.dashboard.table.status')}</TableHead>
                  <TableHead>{t('admin.plans.table.yearly')}</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {plans.map((plan) => (
                  <TableRow key={plan.id}>
                    <TableCell className="font-medium">
                      <div>{plan.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {plan.slug}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <Badge variant="outline" className="w-fit text-xs">
                          {getWorkspaceTypeLabels(t)[plan.workspace_type] ??
                            plan.workspace_type}
                        </Badge>
                        <Badge variant="secondary" className="w-fit text-xs">
                          {getTierLabels(t)[plan.tier] ?? plan.tier}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">
                      {formatCurrency(plan.price_monthly)}
                    </TableCell>
                    <TableCell className="text-sm">
                      {plan.yearly_enabled ? (
                        formatCurrency(plan.price_yearly)
                      ) : (
                        <span className="text-muted-foreground text-xs">
                          {t('admin.dashboard.inactive')}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      <div>{t('admin.plans.limits.users', { count: plan.max_users })}</div>
                      <div>{t('admin.plans.limits.channels', { count: plan.max_channels })}</div>
                      <div>{t('admin.plans.limits.posts', { count: plan.max_scheduled_posts })}</div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={plan.is_active ? 'success' : 'secondary'}>
                        {plan.is_active ? t('admin.dashboard.active') : t('admin.dashboard.inactive')}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {canUpdate ? (
                        <Switch
                          checked={plan.yearly_enabled}
                          onCheckedChange={() => handleToggleYearly(plan)}
                        />
                      ) : (
                        <Badge
                          variant={
                            plan.yearly_enabled ? 'success' : 'secondary'
                          }
                        >
                          {plan.yearly_enabled ? t('admin.dashboard.active') : t('admin.dashboard.inactive')}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        {canUpdate && (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => openEdit(plan)}
                              title={t('admin.plans.edit')}
                            >
                              <Pencil className="size-4" />
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => handleToggleActive(plan)}
                              title={
                                plan.is_active ? t('admin.plans.deactivate') : t('admin.plans.activate')
                              }
                            >
                              {plan.is_active ? (
                                <ToggleRight className="size-4 text-emerald-600" />
                              ) : (
                                <ToggleLeft className="size-4 text-muted-foreground" />
                              )}
                            </Button>
                          </>
                        )}
                        {canArchive && (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                title={t('admin.plans.archive')}
                              >
                                <Trash2 className="size-4 text-destructive" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>
                                  {t('admin.plans.archiveDialogTitle', { name: plan.name })}
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  {t('admin.plans.archiveDialogDescription')}
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>{t('admin.plans.cancel')}</AlertDialogCancel>
                                <AlertDialogAction
                                  variant="destructive"
                                  onClick={() => handleArchive(plan.id)}
                                >
                                  {t('admin.plans.archive')}
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create Form */}
      {canCreate && (
        <Card>
          <CardHeader>
            <CardTitle>{t('admin.plans.addNewTitle')}</CardTitle>
            <CardDescription>{t('admin.plans.addNewDescription')}</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...createForm}>
              <form onSubmit={createForm.handleSubmit(handleCreate)}>
                <PlanFormFields form={createForm} />
                <div className="flex justify-end mt-5">
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting && (
                      <LoaderCircleIcon className="size-4 animate-spin me-2" />
                    )}
                    {t('admin.plans.savePlan')}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
