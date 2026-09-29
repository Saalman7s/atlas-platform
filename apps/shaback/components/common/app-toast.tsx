'use client';

import {
  Alert,
  AlertContent,
  AlertDescription,
  AlertIcon,
  AlertTitle,
} from '@/components/ui/alert';
import { toast } from 'sonner';
import {
  CheckCircle2,
  Info,
  AlertTriangle,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';

export type AppToastVariant = 'success' | 'error' | 'info' | 'warning' | 'default';

type AppToastOptions = {
  title: string;
  description?: string;
  variant?: AppToastVariant;
  duration?: number;
  actionLabel?: string;
  actionHref?: string;
};

const resolveVariant = (variant: AppToastVariant) => {
  switch (variant) {
    case 'success':
      return 'success';
    case 'error':
      return 'destructive';
    case 'info':
      return 'info';
    case 'warning':
      return 'warning';
    default:
      return 'secondary';
  }
};

const resolveIcon = (variant: AppToastVariant) => {
  switch (variant) {
    case 'success':
      return <CheckCircle2 />;
    case 'error':
      return <XCircle />;
    case 'info':
      return <Info />;
    case 'warning':
      return <AlertTriangle />;
    default:
      return <Info />;
  }
};

export const appToast = ({
  title,
  description,
  variant = 'default',
  duration = 4000,
  actionLabel,
  actionHref,
}: AppToastOptions) => {
  toast.custom(
    (t) => (
      <Alert
        variant={resolveVariant(variant)}
        appearance="light"
        close
        onClose={() => toast.dismiss(t)}
      >
        <AlertIcon>{resolveIcon(variant)}</AlertIcon>
        <AlertContent>
          <AlertTitle>{title}</AlertTitle>
          {description ? <AlertDescription>{description}</AlertDescription> : null}
          {actionLabel && actionHref ? (
            <Link
              href={actionHref}
              onClick={() => toast.dismiss(t)}
              className="mt-1 inline-block text-xs font-medium underline underline-offset-2 hover:opacity-80"
            >
              {actionLabel} ←
            </Link>
          ) : null}
        </AlertContent>
      </Alert>
    ),
    { duration },
  );
};

appToast.success = (title: string, description?: string, duration?: number) =>
  appToast({ title, description, variant: 'success', duration });
appToast.error = (title: string, description?: string, duration?: number) =>
  appToast({ title, description, variant: 'error', duration });
appToast.info = (title: string, description?: string, duration?: number) =>
  appToast({ title, description, variant: 'info', duration });
appToast.warning = (title: string, description?: string, duration?: number) =>
  appToast({ title, description, variant: 'warning', duration });
