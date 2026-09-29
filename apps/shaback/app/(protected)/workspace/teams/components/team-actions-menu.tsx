import { useTranslation } from 'react-i18next';
import { EllipsisVertical, Pencil, Trash2, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { Team } from './team-card-helpers';

interface TeamActionsMenuProps {
  team: Team;
  onManageMembers: (team: Team) => void;
  onEdit: (team: Team) => void;
  onDelete: (teamId: string) => void;
}

export function TeamActionsMenu({
  team,
  onManageMembers,
  onEdit,
  onDelete,
}: TeamActionsMenuProps) {
  const { t } = useTranslation();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" mode="icon">
          <EllipsisVertical />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => onManageMembers(team)}>
          <Users className="size-4" />
          {t('workspace.teams.actionsMenu.manageMembers')}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onEdit(team)}>
          <Pencil className="size-4" />
          {t('workspace.teams.actionsMenu.edit')}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="text-destructive focus:text-destructive"
          onClick={() => onDelete(team.id)}
        >
          <Trash2 className="size-4" />
          {t('workspace.teams.actionsMenu.delete')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
