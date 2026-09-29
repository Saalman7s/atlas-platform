'use client';

import {
  AlertTriangle,
  CreditCard,
  Link2,
  Megaphone,
  Send,
  ShieldCheck,
  Unplug,
  UserPlus,
  Users,
} from 'lucide-react';
import { timeAgoFa } from '@/lib/helpers';
import { cn } from '@/lib/utils';
import type { AppNotification, NotificationType } from '@/types';

const TYPE_ICON: Record<NotificationType, typeof Send> = {
  POST_PUBLISHED: Send,
  POST_FAILED: AlertTriangle,
  SCHEDULED_POST_REMINDER: Send,
  CHANNEL_DISCONNECTED: Unplug,
  CHANNEL_RECONNECTED: Link2,
  MEMBER_INVITED: UserPlus,
  MEMBER_JOINED: Users,
  MEMBER_ROLE_CHANGED: ShieldCheck,
  MEMBER_POST_PUBLISHED: Send,
  SUBSCRIPTION_EXPIRING: CreditCard,
  PAYMENT_SUCCEEDED: CreditCard,
  PAYMENT_FAILED: CreditCard,
  SYSTEM_ANNOUNCEMENT: Megaphone,
};

interface NotificationItemProps {
  notification: AppNotification;
  onClick: (notification: AppNotification) => void;
}

export function NotificationItem({ notification, onClick }: NotificationItemProps) {
  const Icon = TYPE_ICON[notification.type] ?? Megaphone;
  const isUnread = !notification.read_at;

  return (
    <button
      type="button"
      onClick={() => onClick(notification)}
      className="flex w-full items-start gap-3 px-5 py-2 text-start hover:bg-muted/50 transition-colors"
    >
      <div className="flex shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary size-9 mt-0.5">
        <Icon className="size-4.5" />
      </div>

      <div className="flex grow flex-col gap-0.5 min-w-0">
        <div className="flex items-center gap-1.5">
          <span
            className={cn(
              'text-sm truncate',
              isUnread ? 'font-semibold text-mono' : 'font-medium text-secondary-foreground',
            )}
          >
            {notification.title}
          </span>
          {isUnread && (
            <span className="size-1.5 shrink-0 rounded-full bg-primary" />
          )}
        </div>

        {notification.body && (
          <span className="text-xs text-muted-foreground line-clamp-2">
            {notification.body}
          </span>
        )}

        <span className="text-xs text-muted-foreground mt-0.5">
          {timeAgoFa(notification.created_at)}
        </span>
      </div>
    </button>
  );
}
