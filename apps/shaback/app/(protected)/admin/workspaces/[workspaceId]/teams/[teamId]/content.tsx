'use client';

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { api } from '@/lib/axios';
import { useRouter } from 'next/navigation';
import { Alert, AlertIcon, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardHeading, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Users } from 'lucide-react';
import { RiErrorWarningFill } from '@remixicon/react';
import { formatDate } from '@/lib/helpers';
import { UserAvatar } from '@/components/common/user-avatar';

interface TeamMember {
  id: string;
  user_id: string;
  user_phone: string;
  user_name: string | null;
  user_avatar_url: string | null;
}

interface Team {
  id: string;
  name: string;
  created_at: string;
  members: TeamMember[];
}

function getInitials(name: string | null, phone: string, t: TFunction): string {
  if (name?.trim()) {
    const parts = name.trim().split(' ');
    return (parts[0][0] + (parts[1]?.[0] || '')).toUpperCase();
  }
  return phone ? phone.slice(-2) : t('admin.users.shared.unknownInitial');
}

export function TeamDetailContent({
  workspaceId,
  teamId,
}: {
  workspaceId: string;
  teamId: string;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const [team, setTeam] = useState<Team | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchTeam = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await api.get<Team>(
          `/api/v1/admin/workspaces/${workspaceId}/teams/${teamId}`
        );
        setTeam(res.data);
      } catch (err: any) {
        console.error('Error fetching team:', err);
        setError(t('admin.workspaceDetail.teamDetail.fetchError'));
      } finally {
        setIsLoading(false);
      }
    };

    fetchTeam();
  }, [workspaceId, teamId, t]);

  if (isLoading) {
    return <Skeleton className="h-96 w-full" />;
  }

  if (error || !team) {
    return (
      <Alert variant="destructive">
        <AlertIcon>
          <RiErrorWarningFill />
        </AlertIcon>
        <AlertTitle>{error || t('admin.workspaceDetail.teamDetail.notFound')}</AlertTitle>
      </Alert>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <Button
          mode="icon"
          variant="ghost"
          onClick={() => router.push(`/admin/workspaces/${workspaceId}/teams`)}
        >
          <ArrowLeft className="size-4" />
        </Button>
        <h1 className="text-2xl font-bold">{t('admin.workspaceDetail.teamDetail.title')}</h1>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* اطلاعات اصلی */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardHeading>{t('admin.workspaceDetail.teamDetail.teamInfo')}</CardHeading>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center size-16 rounded-full bg-primary/10">
                    <Users className="size-8 text-primary" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">{team.name}</h2>
                    <p className="text-muted-foreground">
                      {t('admin.workspaceDetail.membersList.memberCount', { count: team.members.length })}
                    </p>
                  </div>
                </div>

                <div>
                  <label className="text-sm text-muted-foreground">
                    {t('admin.workspaces.table.createdAt')}
                  </label>
                  <p className="text-sm">{formatDate(team.created_at)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* لیست اعضا */}
          <Card className="mt-5">
            <CardHeader>
              <CardHeading>{t('admin.workspaceDetail.teamDetail.teamMembers', { count: team.members.length })}</CardHeading>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {team.members.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    {t('admin.workspaceDetail.teamDetail.noMembers')}
                  </p>
                ) : (
                  team.members.map((member) => (
                    <div
                      key={member.id}
                      className="flex items-center justify-between p-3 border rounded hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <UserAvatar
                          src={member.user_avatar_url || undefined}
                          name={member.user_name}
                          phone={member.user_phone}
                        />
                        <div>
                          <p className="font-medium">
                            {member.user_name || t('admin.users.table.noName')}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {member.user_phone}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* اطلاعات جانبی */}
        <div>
          <Card>
            <CardHeader>
              <CardHeading>{t('admin.workspaceDetail.teamDetail.stats')}</CardHeading>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-muted/50 rounded">
                  <span className="text-sm text-muted-foreground">{t('admin.workspaceDetail.teamsContent.memberCount')}</span>
                  <Badge variant="secondary">{team.members.length}</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
