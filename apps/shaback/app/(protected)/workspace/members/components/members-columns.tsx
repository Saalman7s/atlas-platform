import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ColumnDef, Row } from '@tanstack/react-table';
import { EllipsisVertical } from 'lucide-react';
import { formatDate } from '@/lib/helpers';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header';
import {
  DataGridTableRowSelect,
  DataGridTableRowSelectAll,
} from '@/components/ui/data-grid-table';
import { UserAvatar } from '@/components/common/user-avatar';
import {
  getRoleLabels,
  ROLE_VARIANTS,
  WorkspaceMember,
} from '../../workspace-member-shared';

function ActionsCell({
  row,
  onChangeRole,
  onRemove,
}: {
  row: Row<WorkspaceMember>;
  onChangeRole: (id: string, role: string) => void;
  onRemove: (id: string) => void;
}) {
  const { t } = useTranslation();
  const member = row.original;
  if (member.role === 'owner') return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" mode="icon" className="size-7">
          <EllipsisVertical className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="bottom" align="end">
        {member.role !== 'admin' && (
          <DropdownMenuItem onClick={() => onChangeRole(member.id, 'admin')}>
            {t('workspace.members.columns.promoteToAdmin')}
          </DropdownMenuItem>
        )}
        {member.role !== 'member' && (
          <DropdownMenuItem onClick={() => onChangeRole(member.id, 'member')}>
            {t('workspace.members.columns.demoteToMember')}
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onClick={() => onRemove(member.id)}
        >
          {t('workspace.members.columns.removeFromWorkspace')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function useMemberColumns(
  onChangeRole: (id: string, role: string) => void,
  onRemove: (id: string) => void,
): ColumnDef<WorkspaceMember>[] {
  const { t } = useTranslation();
  const roleLabels = getRoleLabels(t);

  return useMemo<ColumnDef<WorkspaceMember>[]>(
    () => [
      {
        id: 'select',
        header: () => <DataGridTableRowSelectAll />,
        cell: ({ row }) => <DataGridTableRowSelect row={row} />,
        enableSorting: false,
        size: 60,
        meta: {
          headerClassName: 'w-[60px]',
          cellClassName: 'w-[60px]',
        },
      },
      {
        id: 'member',
        accessorFn: (row) => row.user_name ?? row.user_phone,
        header: ({ column }) => (
          <DataGridColumnHeader title={t('workspace.members.columns.member')} column={column} />
        ),
        cell: ({ row }) => (
          <div className="flex items-center gap-2.5">
            <UserAvatar
              src={row.original.user_avatar_url}
              name={row.original.user_name}
              phone={row.original.user_phone}
              className="size-9 shrink-0"
            />
            <div className="flex flex-col gap-0.5">
              <span className="leading-none font-medium text-sm text-mono">
                {row.original.user_name || row.original.user_phone || '—'}
              </span>
              {row.original.user_name && row.original.user_phone && (
                <span className="text-xs text-secondary-foreground font-normal">
                  {row.original.user_phone}
                </span>
              )}
            </div>
          </div>
        ),
        enableSorting: true,
        size: 260,
      },
      {
        id: 'role',
        accessorFn: (row) => row.role,
        header: t('workspace.members.columns.role'),
        cell: ({ row }) => (
          <Badge
            variant={ROLE_VARIANTS[row.original.role] ?? 'secondary'}
            appearance="light"
          >
            {roleLabels[row.original.role] ?? row.original.role}
          </Badge>
        ),
        enableSorting: true,
        size: 140,
      },
      {
        id: 'joined_at',
        accessorFn: (row) => row.joined_at,
        header: ({ column }) => (
          <DataGridColumnHeader title={t('workspace.members.columns.joinedAt')} column={column} />
        ),
        cell: ({ row }) => (
          <span className="text-secondary-foreground font-normal">
            {formatDate(row.original.joined_at)}
          </span>
        ),
        enableSorting: true,
        size: 165,
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => (
          <ActionsCell row={row} onChangeRole={onChangeRole} onRemove={onRemove} />
        ),
        enableSorting: false,
        size: 60,
      },
    ],
    [onChangeRole, onRemove, t, roleLabels],
  );
}
