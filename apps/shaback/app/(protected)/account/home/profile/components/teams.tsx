'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EllipsisVertical, LayoutList, PlusCircle, Users } from 'lucide-react';
import { AvatarGroup } from '@/app/components/partials/common/avatar-group';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { api } from '@/lib/axios';
import type { Team, WorkspaceMember } from '@/types';

interface ITeamsProps {
  teams?: Team[];
  workspaceId?: string | null;
}

// Deterministic progress value based on member count
function teamProgress(count: number): number {
  return Math.min(100, Math.max(10, (count * 17 + 30) % 101));
}

function buildAvatarGroup(members: WorkspaceMember[], unknownInitial: string) {
  const show = members.slice(0, 3);
  const more = members.length - show.length;
  return {
    group: show.map((m) => ({
      path: m.user_avatar_url || undefined,
      fallback: m.user_name ? m.user_name.charAt(0).toUpperCase() : unknownInitial,
      variant: m.user_avatar_url ? '' : 'bg-muted text-xs',
    })),
    more: more > 0
      ? { number: more, variant: 'text-primary-foreground ring-background bg-primary text-xs' }
      : undefined,
  };
}

const Teams = ({ teams = [], workspaceId }: ITeamsProps) => {
  const { t } = useTranslation();
  const [memberMap, setMemberMap] = useState<Record<string, WorkspaceMember[]>>({});

  useEffect(() => {
    if (!workspaceId || teams.length === 0) return;
    Promise.all(
      teams.map((team) =>
        api
          .get<WorkspaceMember[]>(
            `/api/v1/workspaces/${workspaceId}/teams/${team.id}/members`
          )
          .then((res) => ({ teamId: team.id, members: Array.isArray(res.data) ? res.data : [] }))
          .catch(() => ({ teamId: team.id, members: [] }))
      )
    ).then((results) => {
      const map: Record<string, WorkspaceMember[]> = {};
      for (const r of results) map[r.teamId] = r.members;
      setMemberMap(map);
    });
  }, [workspaceId, teams]);

  const renderRow = (team: Team) => {
    const progress = teamProgress(team.members_count);
    const members = memberMap[team.id] ?? [];
    const { group, more } = buildAvatarGroup(
      members,
      t('account.profile.teams.avatarFallback'),
    );

    return (
      <TableRow key={team.id}>
        <TableCell className="text-start py-2">
          <Link
            href="/workspace/teams"
            className="text-sm font-medium text-mono hover:text-primary"
          >
            {team.name}
          </Link>
        </TableCell>
        <TableCell>
          <Progress
            value={progress}
            indicatorClassName="bg-primary"
            className="h-1"
          />
        </TableCell>
        <TableCell>
          <div className="flex justify-end rtl:justify-start shrink-0">
            {group.length > 0 ? (
              <AvatarGroup group={group} more={more} />
            ) : (
              <span className="text-xs text-secondary-foreground">
                {t('account.profile.teams.memberCount', {
                  count: team.members_count,
                })}
              </span>
            )}
          </div>
        </TableCell>
        <TableCell className="text-end text-sm font-medium text-secondary-foreground">
          {t('account.profile.teams.memberCount', { count: team.members_count })}
        </TableCell>
        <TableCell className="text-start">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" mode="icon">
                <EllipsisVertical />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-[175px]" side="bottom" align="end">
              <DropdownMenuItem asChild>
                <Link href="/workspace/teams">
                  <Users className="size-4" />
                  <span>{t('account.profile.teams.viewMembers')}</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/workspace/teams">
                  <LayoutList className="size-4" />
                  <span>{t('account.profile.teams.editTeam')}</span>
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </TableCell>
      </TableRow>
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('account.profile.teams.title')}</CardTitle>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" mode="icon">
              <EllipsisVertical />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-[175px]" side="bottom" align="end">
            <DropdownMenuItem asChild>
              <Link href="/workspace/teams">
                <LayoutList className="size-4" />
                <span>{t('account.profile.teams.allTeams')}</span>
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/workspace/teams">
                <PlusCircle className="size-4" />
                <span>{t('account.profile.teams.createTeam')}</span>
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </CardHeader>
      <CardContent className="kt-scrollable-x-auto p-0">
        {teams.length === 0 ? (
          <div className="p-5 text-sm text-secondary-foreground">
            {t('account.profile.teams.empty')}
          </div>
        ) : (
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                <TableHead className="min-w-52 font-normal! text-secondary-foreground! h-10">
                  {t('account.profile.teams.columns.name')}
                </TableHead>
                <TableHead className="min-w-40 font-normal! text-secondary-foreground! h-10">
                  {t('account.profile.teams.columns.progress')}
                </TableHead>
                <TableHead className="text-end min-w-32 font-normal! text-secondary-foreground! h-10">
                  {t('account.profile.teams.columns.members')}
                </TableHead>
                <TableHead className="text-end min-w-28 font-normal! text-secondary-foreground! h-10">
                  {t('account.profile.teams.columns.count')}
                </TableHead>
                <TableHead className="w-[30px] h-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {teams.map((team) => renderRow(team))}
            </TableBody>
          </Table>
        )}
      </CardContent>
      <CardFooter className="justify-center">
        <Button mode="link" underlined="dashed" asChild>
          <Link href="/workspace/teams">
            {t('account.profile.teams.allTeams')}
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
};

export { Teams };
