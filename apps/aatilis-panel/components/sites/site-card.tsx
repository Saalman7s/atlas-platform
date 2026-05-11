// src/components/sites/site-card.tsx
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { format as formatJalali } from 'date-fns-jalali';
import { faIR } from 'date-fns-jalali/locale';
import { Lock, LockOpen, FileText, BarChart3, Trash2, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useDeleteSite, useUpdateSite } from '@/hooks/useAPI';
import { getSiteDisplayName, getSiteUrl } from '@/lib/site-utils';

export type SiteStatus =
  | 'ACTIVE'
  | 'PENDING'
  | 'SUSPENDED'
  | 'MIGRATING'
  | 'DELETED'
  | 'INSTALLING';

export interface SiteCardData {
  id: string;
  userId: string;
  domain: string | null;
  subdomain: string;
  aaPanelSiteName?: string | null;   // ← اضافه شد
  wpVersion: string;
  status: SiteStatus;
  sslEnabled: boolean;
  litespeedCache: boolean;
  createdAt: string;
  user?: {
    id: string;
    name: string;
    email: string;
  } | null;
}

interface SiteCardProps {
  site: SiteCardData;
  users?: Array<{ id: string; name: string; email: string }>;
  canAssign?: boolean;
}

const STATUS_CONFIG: Record<SiteStatus, { label: string; className: string }> = {
  ACTIVE: {
    label: 'فعال',
    className: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
  },
  PENDING: {
    label: 'در انتظار',
    className: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
  },
  INSTALLING: {
    label: 'در حال نصب',
    className: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  },
  SUSPENDED: {
    label: 'تعلیق',
    className: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
  },
  MIGRATING: {
    label: 'در حال مهاجرت',
    className: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
  },
  DELETED: {
    label: 'حذف شده',
    className: 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400',
  },
};

function formatDate(dateStr: string): string {
  try {
    return formatJalali(new Date(dateStr), 'dd MMMM yyyy', { locale: faIR });
  } catch {
    return new Date(dateStr).toLocaleDateString('fa-IR');
  }
}

export function SiteCard({ site, users = [], canAssign = false }: SiteCardProps) {
  const deleteSite = useDeleteSite(site.id);
  const updateSite = useUpdateSite(site.id);
  const [assigneeId, setAssigneeId] = useState(site.userId || '');

  // ── عنوان نمایشی: domain > aaPanelSiteName > subdomain ──────────────
  const displayName = getSiteDisplayName(site);
  // ── آدرس برای لینک WP Admin ──────────────────────────────────────────
  const wpAdminUrl = `${getSiteUrl(site)}/wp-admin`;

  const status = STATUS_CONFIG[site.status] ?? STATUS_CONFIG.PENDING;

  const handleDelete = async () => {
    try {
      await deleteSite.mutateAsync();
      toast.success('سایت با موفقیت حذف شد');
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'خطا در حذف سایت';
      toast.error(message);
    }
  };

  const handleAssign = async () => {
    if (!assigneeId) {
      toast.error('کاربر مقصد را انتخاب کنید');
      return;
    }
    try {
      await updateSite.mutateAsync({ userId: assigneeId });
      toast.success('سایت با موفقیت اختصاص داده شد');
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'خطا در اختصاص سایت';
      toast.error(message);
    }
  };

  return (
    <Card className="flex flex-col">
      <CardHeader>
        {/* عنوان: aatilis.local یا aatilis.ir — نه aatilis-local.aatilis.ir */}
        <CardTitle>{displayName}</CardTitle>
        <Badge size="sm" variant="success" appearance="light">
          {status.label}
        </Badge>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col gap-3">
        {/* Meta info */}
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            {site.sslEnabled ? (
              <Lock className="w-3 h-3 text-green-600" />
            ) : (
              <LockOpen className="w-3 h-3 text-gray-400" />
            )}
            {site.sslEnabled ? 'SSL فعال' : 'SSL غیرفعال'}
          </span>
          <span>ساخته شده: {formatDate(site.createdAt)}</span>
        </div>

        {/* Owner info for admin */}
        {site.user && canAssign && (
          <p className="text-xs text-muted-foreground">
            مالک: {site.user.name || '-'} ({site.user.email})
          </p>
        )}

        {/* Assign dropdown for admin */}
        {canAssign && (
          <div className="space-y-1.5">
            <p className="text-xs text-muted-foreground">اختصاص به کاربر</p>
            <div className="flex gap-2">
              <select
                className="flex-1 h-8 rounded-md border border-input bg-background px-2 text-xs"
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
              >
                <option value="">انتخاب کاربر</option>
                {users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name} ({user.email})
                  </option>
                ))}
              </select>
              <Button
                size="sm"
                variant="outline"
                className="h-8 px-3 text-xs"
                onClick={handleAssign}
                disabled={updateSite.isPending}
              >
                {updateSite.isPending ? '...' : 'ثبت'}
              </Button>
            </div>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex gap-1.5 mt-auto pt-1">
          <a
            href={wpAdminUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1"
          >
            <Button size="sm" variant="outline" className="w-full gap-1 text-xs h-8">
              <ExternalLink className="w-3.5 h-3.5" />
              WP Admin
            </Button>
          </a>

          <Link href={`/dashboard/sites/${site.id}/files`} className="flex-1">
            <Button size="sm" variant="outline" className="w-full gap-1 text-xs h-8">
              <FileText className="w-3.5 h-3.5" />
              فایل‌ها
            </Button>
          </Link>

          <Link href={`/dashboard/sites/${site.id}`} className="flex-1">
            <Button size="sm" variant="outline" className="w-full gap-1 text-xs h-8">
              <BarChart3 className="w-3.5 h-3.5" />
              جزئیات
            </Button>
          </Link>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                size="sm"
                variant="destructive"
                className="h-8 px-2"
                disabled={deleteSite.isPending}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogTitle>حذف سایت</AlertDialogTitle>
              <AlertDialogDescription>
                آیا از حذف{' '}
                <strong dir="ltr">{displayName}</strong>{' '}
                مطمئن هستید؟ این عملیات قابل بازگشت نیست. تمام فایل‌ها و
                پایگاه‌داده‌ها حذف خواهند شد.
              </AlertDialogDescription>
              <div className="flex gap-2 justify-end mt-2">
                <AlertDialogCancel>انصراف</AlertDialogCancel>
                <AlertDialogAction onClick={handleDelete} variant="destructive">
                  {deleteSite.isPending ? 'در حال حذف...' : 'حذف'}
                </AlertDialogAction>
              </div>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </CardContent>
    </Card>
  );
}
