'use client';

import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { UserAvatar } from '@/components/common/user-avatar';
import { formatDate } from '@/lib/helpers';

interface TeamMember {
  id: string;
  user_id: string;
  user_phone: string | null;
  user_name: string | null;
  user_avatar_url: string | null;
  joined_at: string;
}

interface Team {
  id: string;
  name: string;
  created_at: string;
  members?: TeamMember[];
}

interface TeamsProps {
  teams: Team[];
}

export function Teams({ teams }: TeamsProps) {
  const { t } = useTranslation();
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle>{t('admin.workspaceDetail.teams.title')}</CardTitle>
        <Badge variant="secondary">{t('admin.workspaceDetail.teams.teamCount', { count: teams.length })}</Badge>
      </CardHeader>
      <CardContent className="p-0">
        {teams.length === 0 ? (
          <div className="text-center text-muted-foreground py-8">
            {t('admin.workspaceDetail.teams.noTeams')}
          </div>
        ) : (
          <div className="space-y-6 p-6">
            {teams.slice(0, 5).map((team) => (
              <div key={team.id} className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-semibold">{team.name}</h4>
                    <p className="text-sm text-muted-foreground">
                      {t('admin.workspaceDetail.teams.createdAt', { date: formatDate(team.created_at) })}
                    </p>
                  </div>
                  <Badge variant="outline">
                    {t('admin.workspaceDetail.membersList.memberCount', { count: team.members?.length || 0 })}
                  </Badge>
                </div>
                {team.members && team.members.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {team.members.slice(0, 5).map((member) => (
                      <div
                        key={member.id}
                        className="flex items-center gap-2 bg-muted/50 rounded-lg px-3 py-2"
                      >
                        <UserAvatar
                          src={member.user_avatar_url || undefined}
                          name={member.user_name || member.user_phone || t('admin.workspaceDetail.membersList.user')}
                          phone={member.user_phone || ''}
                          size="xs"
                        />
                        <span className="text-sm">
                          {member.user_name || member.user_phone}
                        </span>
                      </div>
                    ))}
                    {team.members.length > 5 && (
                      <div className="flex items-center px-3 py-2 text-sm text-muted-foreground">
                        {t('admin.workspaceDetail.teams.morePeople', { count: team.members.length - 5 })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
            {teams.length > 5 && (
              <div className="pt-4 border-t">
                <p className="text-sm text-muted-foreground text-center">
                  {t('admin.workspaceDetail.teams.moreTeams', { count: teams.length - 5 })}
                </p>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
