import { FileText } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatDate } from '@/lib/helpers';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { UserAvatar } from '@/components/common/user-avatar';
import {
  getRoleLabels,
  ROLE_VARIANTS,
  WorkspaceMember,
} from '../../workspace-member-shared';

interface MemberAuthorCardProps {
  member: WorkspaceMember;
}

export function MemberAuthorCard({ member }: MemberAuthorCardProps) {
  const { t } = useTranslation();
  const roleLabels = getRoleLabels(t);

  return (
    <Card className="overflow-hidden rounded-xl">
      <CardContent className="flex flex-col items-center text-center gap-3.5 pt-7.5 pb-6">
        <UserAvatar
          src={member.user_avatar_url}
          name={member.user_name}
          phone={member.user_phone}
          className="size-16"
        />
        <div className="flex flex-col gap-1">
          <span className="text-base font-medium text-mono">
            {member.user_name || member.user_phone || '—'}
          </span>
          {member.user_name && member.user_phone && (
            <span className="text-xs text-secondary-foreground">
              {member.user_phone}
            </span>
          )}
        </div>
        <Badge variant={ROLE_VARIANTS[member.role] ?? 'secondary'} size="sm">
          {roleLabels[member.role] ?? member.role}
        </Badge>
        <div className="flex items-center gap-4 w-full justify-center border-t pt-3.5 mt-1">
          <div className="flex items-center gap-1.5 text-sm text-secondary-foreground">
            <FileText className="size-3.5" />
            {t('workspace.members.authorCard.postsCount', { count: member.posts_count ?? 0 })}
          </div>
          <div className="text-sm text-secondary-foreground">
            {t('workspace.members.authorCard.memberSince', { date: formatDate(member.joined_at) })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
