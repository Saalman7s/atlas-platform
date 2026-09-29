// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/members/team-members/components/members.tsx
'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Toolbar,
  ToolbarActions,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/app/components/partials/common/toolbar';
import { LayoutGrid, List, UserRoundPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Container } from '@/components/common/container';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { WorkspaceAccessGuard } from '@/components/workspace/workspace-access-guard';
import { WorkspacePageNavbar } from '@/app/(protected)/workspace/page-navbar';
import { InviteMemberDialog } from './components/invite-member-dialog';
import { MemberAuthorCard } from './components/member-author-card';
import { MembersEmptyState } from './components/members-empty-state';
import { MembersTableCard } from './components/members-table-card';
import { useWorkspaceMembers } from './components/use-workspace-members';

export const dynamic = 'force-dynamic';

export default function WorkspaceMembersPage() {
  const { t } = useTranslation();
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const {
    activeWorkspace,
    members,
    loading,
    inviteOpen,
    setInviteOpen,
    invitePhone,
    setInvitePhone,
    inviteRole,
    setInviteRole,
    inviting,
    searchQuery,
    setSearchQuery,
    selectedRoles,
    setSelectedRoles,
    roleCounts,
    filteredData,
    table,
    handleInvite,
  } = useWorkspaceMembers();

  return (
    <WorkspaceAccessGuard requiredTypes={['team', 'organization']}>
      <>
        <WorkspacePageNavbar />
        <Container>
          <Toolbar>
            <ToolbarHeading>
              <ToolbarPageTitle
                text={
                  members.length
                    ? t('workspace.members.page.titleWithCount', { count: members.length })
                    : t('workspace.members.page.title')
                }
              />
              <ToolbarDescription>
                {activeWorkspace?.name
                  ? t('workspace.members.page.descriptionNamed', { name: activeWorkspace.name })
                  : t('workspace.members.page.descriptionGeneric')}
              </ToolbarDescription>
            </ToolbarHeading>
            <ToolbarActions>
              <ToggleGroup
                type="single"
                variant="outline"
                value={viewMode}
                onValueChange={(value) => {
                  if (value) setViewMode(value as 'table' | 'cards');
                }}
              >
                <ToggleGroupItem value="table">
                  <List size={16} />
                </ToggleGroupItem>
                <ToggleGroupItem value="cards">
                  <LayoutGrid size={16} />
                </ToggleGroupItem>
              </ToggleGroup>
              <Button onClick={() => setInviteOpen(true)}>
                <UserRoundPlus />
                {t('workspace.members.common.addMember')}
              </Button>
            </ToolbarActions>
          </Toolbar>
        </Container>

        <Container>
          {loading ? (
            <Card>
              <div className="px-6 py-12 text-center text-sm text-muted-foreground">
                {t('workspace.members.page.loading')}
              </div>
            </Card>
          ) : members.length === 0 ? (
            <Card>
              <MembersEmptyState onInvite={() => setInviteOpen(true)} />
            </Card>
          ) : viewMode === 'cards' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-7.5">
              {filteredData.map((member) => (
                <MemberAuthorCard key={member.id} member={member} />
              ))}
            </div>
          ) : (
            <MembersTableCard
              table={table}
              filteredCount={filteredData.length}
              searchQuery={searchQuery}
              onSearchQueryChange={setSearchQuery}
              selectedRoles={selectedRoles}
              onSelectedRolesChange={setSelectedRoles}
              roleCounts={roleCounts}
              onInvite={() => setInviteOpen(true)}
            />
          )}
        </Container>

        <InviteMemberDialog
          open={inviteOpen}
          onOpenChange={setInviteOpen}
          phone={invitePhone}
          onPhoneChange={setInvitePhone}
          role={inviteRole}
          onRoleChange={setInviteRole}
          inviting={inviting}
          onSubmit={handleInvite}
        />
      </>
    </WorkspaceAccessGuard>
  );
}
