import type { TFunction } from 'i18next';
import { getInitials, WorkspaceMember } from '../../workspace-member-shared';

export interface Team {
  id: string;
  workspace_id: string;
  name: string;
  created_at: string;
  members_count: number;
}

export function teamToCard(team: Team, members: WorkspaceMember[], t: TFunction) {
  const avatarGroup = members.slice(0, 3).map((m) => ({
    path: m.user_avatar_url ?? undefined,
    fallback: getInitials(m.user_name, m.user_phone ?? undefined, t),
    variant: 'size-7',
  }));
  const extra = Math.max(0, team.members_count - 3);
  if (extra > 0) {
    avatarGroup.push({
      path: undefined,
      fallback: `+${extra}`,
      variant: 'text-primary-foreground ring-background bg-primary size-7',
    });
  }
  return {
    logo: 'people.svg',
    title: team.name,
    description: t('workspace.teams.cardHelpers.membersCountLabel', {
      count: team.members_count.toLocaleString('fa-IR'),
    }),
    status: { variant: 'primary' as const, label: t('workspace.teams.cardHelpers.activeStatus') },
    team: { size: 'size-7', group: avatarGroup },
    statistics: [
      {
        total: team.members_count.toLocaleString('fa-IR'),
        description: t('workspace.teams.cardHelpers.membersLabel'),
      },
      {
        total: new Date(team.created_at).toLocaleDateString('fa-IR'),
        description: t('workspace.teams.cardHelpers.createdAtLabel'),
      },
    ],
    progress: { variant: 'bg-primary', value: Math.min(100, team.members_count * 10) },
  };
}
