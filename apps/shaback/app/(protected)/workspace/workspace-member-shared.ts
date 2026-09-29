// Shared between workspace/members/page.tsx and workspace/teams/page.tsx
import type { TFunction } from 'i18next';

export interface WorkspaceMember {
  id: string;
  user_id: string;
  role: string;
  joined_at: string;
  user_phone?: string | null;
  user_name?: string | null;
  user_avatar_url?: string | null;
  posts_count?: number;
}

// A module-scope object can't call t() reactively, so this is a function
// taking t as a parameter instead — call it inside the component/hook that
// already has it from useTranslation().
export function getRoleLabels(t: TFunction): Record<string, string> {
  return {
    owner: t('workspace.shared.roles.owner'),
    admin: t('workspace.shared.roles.admin'),
    member: t('workspace.shared.roles.member'),
  };
}

export const ROLE_VARIANTS: Record<string, 'primary' | 'success' | 'secondary'> = {
  owner: 'primary',
  admin: 'success',
  member: 'secondary',
};

export function getInitials(
  name: string | null | undefined,
  phone: string | undefined,
  t: TFunction,
): string {
  if (name?.trim()) {
    const parts = name.trim().split(' ');
    return (parts[0][0] + (parts[1]?.[0] || '')).toUpperCase();
  }
  return phone ? phone.slice(-2) : t('workspace.shared.unknownInitial');
}
