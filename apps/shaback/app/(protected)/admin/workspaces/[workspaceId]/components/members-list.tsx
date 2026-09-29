'use client';

import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { UserAvatar } from '@/components/common/user-avatar';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatDate } from '@/lib/helpers';

interface Member {
  id: string;
  workspace_id: string;
  user_id: string;
  role: string;
  joined_at: string;
  user_phone: string | null;
  user_name: string | null;
  user_avatar_url: string | null;
}

interface MembersListProps {
  members: Member[];
}

function getWorkspaceRoleLabels(t: TFunction): Record<string, string> {
  return {
    owner: t('admin.workspaceDetail.membersList.roles.owner'),
    admin: t('admin.workspaceDetail.membersList.roles.admin'),
    member: t('admin.workspaceDetail.membersList.roles.member'),
  };
}

export function MembersList({ members }: MembersListProps) {
  const { t } = useTranslation();
  const workspaceRoleLabels = getWorkspaceRoleLabels(t);
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle>{t('admin.workspaceDetail.membersList.title')}</CardTitle>
        <Badge variant="secondary">{t('admin.workspaceDetail.membersList.memberCount', { count: members.length })}</Badge>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('admin.users.table.user')}</TableHead>
              <TableHead>{t('admin.workspaceDetail.membersList.role')}</TableHead>
              <TableHead>{t('admin.users.table.joinDate')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {members.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} className="text-center text-muted-foreground py-6">
                  {t('admin.workspaceDetail.membersList.noMembers')}
                </TableCell>
              </TableRow>
            ) : (
              members.slice(0, 5).map((member) => (
                <TableRow key={member.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <UserAvatar
                        src={member.user_avatar_url || undefined}
                        name={member.user_name || member.user_phone || t('admin.workspaceDetail.membersList.user')}
                        phone={member.user_phone || ''}
                        size="sm"
                      />
                      <div>
                        <p className="text-sm font-medium">
                          {member.user_name || t('admin.users.table.noName')}
                        </p>
                        <p className="text-xs text-muted-foreground font-mono">
                          {member.user_phone}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {workspaceRoleLabels[member.role] || member.role}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatDate(member.joined_at)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        {members.length > 5 && (
          <div className="p-4 border-t">
            <p className="text-sm text-muted-foreground text-center">
              {t('admin.workspaceDetail.membersList.moreMembers', { count: members.length - 5 })}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
