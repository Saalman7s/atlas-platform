import { useTranslation } from 'react-i18next';
import { LayoutGrid, List } from 'lucide-react';
import { CardProjectExtended, CardProjectExtendedRow } from '@/app/components/partials/cards';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { TeamsEmptyState } from '../empty-state';
import { TeamActionsMenu } from './team-actions-menu';
import { teamToCard, type Team } from './team-card-helpers';
import type { WorkspaceMember } from '../../workspace-member-shared';

interface TeamsListProps {
  loading: boolean;
  teams: Team[];
  teamMembersMap: Record<string, WorkspaceMember[]>;
  activeView: string;
  onActiveViewChange: (view: string) => void;
  onManageMembers: (team: Team) => void;
  onEdit: (team: Team) => void;
  onDelete: (teamId: string) => void;
  onCreate: () => void;
}

export function TeamsList({
  loading,
  teams,
  teamMembersMap,
  activeView,
  onActiveViewChange,
  onManageMembers,
  onEdit,
  onDelete,
  onCreate,
}: TeamsListProps) {
  const { t } = useTranslation();

  if (loading) {
    return (
      <div className="py-16 text-center text-sm text-muted-foreground">
        {t('workspace.teams.list.loading')}
      </div>
    );
  }

  if (teams.length === 0) {
    return <TeamsEmptyState onCreate={onCreate} />;
  }

  const renderActions = (team: Team) => (
    <TeamActionsMenu
      team={team}
      onManageMembers={onManageMembers}
      onEdit={onEdit}
      onDelete={onDelete}
    />
  );

  return (
    <div className="flex flex-col items-stretch gap-5 lg:gap-7.5">
      <div className="flex flex-wrap items-center gap-5 justify-between">
        <h3 className="text-lg text-mono font-semibold">
          {t('workspace.teams.list.countLabel', { count: teams.length.toLocaleString('fa-IR') })}
        </h3>
        <ToggleGroup
          type="single"
          variant="outline"
          value={activeView}
          onValueChange={(v) => {
            if (v) onActiveViewChange(v);
          }}
        >
          <ToggleGroupItem value="cards">
            <LayoutGrid size={16} />
          </ToggleGroupItem>
          <ToggleGroupItem value="list">
            <List size={16} />
          </ToggleGroupItem>
        </ToggleGroup>
      </div>

      {activeView === 'cards' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 lg:gap-7.5">
          {teams.map((team) => {
            const card = teamToCard(team, teamMembersMap[team.id] ?? [], t);
            return (
              <CardProjectExtended
                key={team.id}
                {...card}
                url="#"
                actions={renderActions(team)}
              />
            );
          })}
        </div>
      )}

      {activeView === 'list' && (
        <div className="flex flex-col gap-5 lg:gap-7.5">
          {teams.map((team) => {
            const card = teamToCard(team, teamMembersMap[team.id] ?? [], t);
            return (
              <CardProjectExtendedRow
                key={team.id}
                {...card}
                url="#"
                actions={renderActions(team)}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
