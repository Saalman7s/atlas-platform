// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/public-profile/projects/2-columns/page.tsx
'use client';

export const dynamic = 'force-dynamic';
import { WorkspaceAccessGuard } from '@/components/workspace/workspace-access-guard';

import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { Container } from '@/components/common/container';
import {
  Toolbar,
  ToolbarActions,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/app/components/partials/common/toolbar';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { WorkspacePageNavbar } from '@/app/(protected)/workspace/page-navbar';
import { CreateTeamDialog } from './components/create-team-dialog';
import { EditTeamDialog } from './components/edit-team-dialog';
import { TeamMembersDialog } from './components/team-members-dialog';
import { TeamsList } from './components/teams-list';
import { TeamsSidebar } from './components/teams-sidebar';
import { useTeams } from './components/use-teams';

export default function WorkspaceTeamsPage() {
  const { t } = useTranslation();
  const {
    activeWorkspace,
    teams,
    teamMembersMap,
    loading,
    activeView,
    setActiveView,
    createOpen,
    setCreateOpen,
    teamName,
    setTeamName,
    creating,
    handleCreateTeam,
    editTeam,
    setEditTeam,
    editName,
    setEditName,
    saving,
    handleEditTeam,
    viewTeam,
    setViewTeam,
    teamMembers,
    loadingMembers,
    allMembers,
    addingMember,
    openTeamMembers,
    handleAddMemberToTeam,
    handleRemoveMemberFromTeam,
    handleDeleteTeam,
    teamMemberIds,
  } = useTeams();

  return (
    <WorkspaceAccessGuard requiredTypes={['organization']}>
      <Fragment>
        <WorkspacePageNavbar />
        <Container>
          <Toolbar>
            <ToolbarHeading>
              <ToolbarPageTitle text={t('workspace.teams.page.title')} />
              <ToolbarDescription>
                {t('workspace.teams.page.description', { name: activeWorkspace?.name })}
              </ToolbarDescription>
            </ToolbarHeading>
            <ToolbarActions>
              <Button onClick={() => setCreateOpen(true)}>
                <Plus />
                {t('workspace.teams.page.newTeam')}
              </Button>
            </ToolbarActions>
          </Toolbar>
        </Container>

        <Container>
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 lg:gap-7.5">
            <div className="xl:col-span-2">
              <TeamsList
                loading={loading}
                teams={teams}
                teamMembersMap={teamMembersMap}
                activeView={activeView}
                onActiveViewChange={setActiveView}
                onManageMembers={openTeamMembers}
                onEdit={(team) => {
                  setEditTeam(team);
                  setEditName(team.name);
                }}
                onDelete={handleDeleteTeam}
                onCreate={() => setCreateOpen(true)}
              />
            </div>
            <TeamsSidebar />
          </div>
        </Container>

        <CreateTeamDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          teamName={teamName}
          onTeamNameChange={setTeamName}
          creating={creating}
          onSubmit={handleCreateTeam}
        />

        <EditTeamDialog
          editTeam={editTeam}
          onClose={() => setEditTeam(null)}
          editName={editName}
          onEditNameChange={setEditName}
          saving={saving}
          onSubmit={handleEditTeam}
        />

        <TeamMembersDialog
          viewTeam={viewTeam}
          onClose={() => setViewTeam(null)}
          loadingMembers={loadingMembers}
          teamMembers={teamMembers}
          allMembers={allMembers}
          teamMemberIds={teamMemberIds}
          addingMember={addingMember}
          onAddMember={handleAddMemberToTeam}
          onRemoveMember={handleRemoveMemberFromTeam}
        />
      </Fragment>
    </WorkspaceAccessGuard>
  );
}
