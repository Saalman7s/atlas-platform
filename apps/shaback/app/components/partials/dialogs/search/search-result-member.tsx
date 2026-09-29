'use client';

import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { getRoleLabels, ROLE_VARIANTS } from '@/app/(protected)/workspace/workspace-member-shared';
import type { SearchMemberResult } from '@/hooks/use-global-search';

function getInitials(name: string | null, email: string | null, t: TFunction): string {
  if (name?.trim()) {
    const parts = name.trim().split(' ');
    return (parts[0][0] + (parts[1]?.[0] || '')).toUpperCase();
  }
  return email ? email[0].toUpperCase() : t('workspace.shared.unknownInitial');
}

export function SearchResultMember({
  item,
  onSelect,
}: {
  item: SearchMemberResult;
  onSelect: () => void;
}) {
  const { t } = useTranslation();
  const roleLabels = getRoleLabels(t);

  return (
    <button
      type="button"
      onClick={onSelect}
      className="flex items-center gap-2.5 w-full text-start rounded-lg px-3 py-2.5 hover:bg-accent transition-colors"
    >
      <Avatar className="size-9 shrink-0">
        <AvatarFallback>{getInitials(item.full_name, item.email, t)}</AvatarFallback>
      </Avatar>
      <div className="flex flex-col min-w-0 grow">
        <span className="text-sm font-semibold text-mono truncate">
          {item.full_name || item.email || '—'}
        </span>
        {item.email && (
          <span className="text-xs text-muted-foreground truncate">{item.email}</span>
        )}
      </div>
      <Badge size="sm" variant={ROLE_VARIANTS[item.role] ?? 'secondary'} appearance="light">
        {roleLabels[item.role] ?? item.role}
      </Badge>
    </button>
  );
}
