import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '@/lib/axios';
import { useWorkspaceStore } from '@/store/workspaceStore';
import { appToast } from '@/components/common/app-toast';
import type { WorkspaceMember } from '../../workspace-member-shared';
import type { Team } from './team-card-helpers';

export function useTeams() {
  const { t } = useTranslation();
  const workspaces = useWorkspaceStore((s) => s.workspaces);
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const fetchWorkspaces = useWorkspaceStore((s) => s.fetchWorkspaces);

  const [teams, setTeams] = useState<Team[]>([]);
  const [teamMembersMap, setTeamMembersMap] = useState<Record<string, WorkspaceMember[]>>({});
  const [loading, setLoading] = useState(false);
  const [activeView, setActiveView] = useState('cards');

  // Create team dialog
  const [createOpen, setCreateOpen] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [creating, setCreating] = useState(false);

  // Edit team dialog
  const [editTeam, setEditTeam] = useState<Team | null>(null);
  const [editName, setEditName] = useState('');
  const [saving, setSaving] = useState(false);

  // Team members dialog
  const [viewTeam, setViewTeam] = useState<Team | null>(null);
  const [teamMembers, setTeamMembers] = useState<WorkspaceMember[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [allMembers, setAllMembers] = useState<WorkspaceMember[]>([]);
  const [addingMember, setAddingMember] = useState<string | null>(null);

  const activeWorkspace = useMemo(
    () => workspaces.find((w) => w.id === activeWorkspaceId) || null,
    [workspaces, activeWorkspaceId],
  );

  useEffect(() => {
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  const loadTeams = useCallback(async () => {
    if (!activeWorkspaceId) return;
    setLoading(true);
    try {
      const { data } = await api.get<Team[]>(`/api/v1/workspaces/${activeWorkspaceId}/teams`);
      setTeams(data);
      // load first 3 members for each team for avatars
      const map: Record<string, WorkspaceMember[]> = {};
      await Promise.all(
        data.map(async (team) => {
          try {
            const res = await api.get<WorkspaceMember[]>(
              `/api/v1/workspaces/${activeWorkspaceId}/teams/${team.id}/members`,
            );
            map[team.id] = res.data;
          } catch {
            map[team.id] = [];
          }
        }),
      );
      setTeamMembersMap(map);
    } catch (err: any) {
      appToast.error(err?.response?.data?.detail || t('workspace.teams.toasts.fetchError'));
    } finally {
      setLoading(false);
    }
  }, [activeWorkspaceId, t]);

  useEffect(() => {
    loadTeams();
  }, [loadTeams]);

  const handleCreateTeam = async () => {
    if (!activeWorkspaceId || !teamName.trim()) return;
    setCreating(true);
    try {
      await api.post(`/api/v1/workspaces/${activeWorkspaceId}/teams`, { name: teamName.trim() });
      appToast.success(t('workspace.teams.toasts.createSuccess'));
      setTeamName('');
      setCreateOpen(false);
      await loadTeams();
    } catch (err: any) {
      appToast.error(err?.response?.data?.detail || t('workspace.teams.toasts.createError'));
    } finally {
      setCreating(false);
    }
  };

  const handleEditTeam = async () => {
    if (!activeWorkspaceId || !editTeam || !editName.trim()) return;
    setSaving(true);
    try {
      await api.put(`/api/v1/workspaces/${activeWorkspaceId}/teams/${editTeam.id}`, {
        name: editName.trim(),
      });
      appToast.success(t('workspace.teams.toasts.editSuccess'));
      setEditTeam(null);
      await loadTeams();
    } catch (err: any) {
      appToast.error(err?.response?.data?.detail || t('workspace.teams.toasts.editError'));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTeam = async (teamId: string) => {
    if (!activeWorkspaceId) return;
    try {
      await api.delete(`/api/v1/workspaces/${activeWorkspaceId}/teams/${teamId}`);
      appToast.success(t('workspace.teams.toasts.deleteSuccess'));
      await loadTeams();
    } catch (err: any) {
      appToast.error(err?.response?.data?.detail || t('workspace.teams.toasts.deleteError'));
    }
  };

  const openTeamMembers = async (team: Team) => {
    setViewTeam(team);
    setLoadingMembers(true);
    try {
      const [teamMembersRes, allMembersRes] = await Promise.all([
        api.get<WorkspaceMember[]>(
          `/api/v1/workspaces/${activeWorkspaceId}/teams/${team.id}/members`,
        ),
        api.get<WorkspaceMember[]>(`/api/v1/workspaces/${activeWorkspaceId}/members`),
      ]);
      setTeamMembers(teamMembersRes.data);
      setAllMembers(allMembersRes.data);
    } catch (err: any) {
      appToast.error(err?.response?.data?.detail || t('workspace.teams.toasts.membersFetchError'));
    } finally {
      setLoadingMembers(false);
    }
  };

  const handleAddMemberToTeam = async (memberId: string) => {
    if (!activeWorkspaceId || !viewTeam) return;
    setAddingMember(memberId);
    try {
      await api.post(
        `/api/v1/workspaces/${activeWorkspaceId}/teams/${viewTeam.id}/members`,
        { member_id: memberId },
      );
      appToast.success(t('workspace.teams.toasts.addMemberSuccess'));
      const [teamMembersRes] = await Promise.all([
        api.get<WorkspaceMember[]>(
          `/api/v1/workspaces/${activeWorkspaceId}/teams/${viewTeam.id}/members`,
        ),
      ]);
      setTeamMembers(teamMembersRes.data);
      await loadTeams();
    } catch (err: any) {
      appToast.error(err?.response?.data?.detail || t('workspace.teams.toasts.addMemberError'));
    } finally {
      setAddingMember(null);
    }
  };

  const handleRemoveMemberFromTeam = async (memberId: string) => {
    if (!activeWorkspaceId || !viewTeam) return;
    setAddingMember(memberId);
    try {
      await api.delete(
        `/api/v1/workspaces/${activeWorkspaceId}/teams/${viewTeam.id}/members/${memberId}`,
      );
      appToast.success(t('workspace.teams.toasts.removeMemberSuccess'));
      setTeamMembers((prev) => prev.filter((m) => m.id !== memberId));
      await loadTeams();
    } catch (err: any) {
      appToast.error(err?.response?.data?.detail || t('workspace.teams.toasts.removeMemberError'));
    } finally {
      setAddingMember(null);
    }
  };

  const teamMemberIds = useMemo(
    () => new Set(teamMembers.map((m) => m.id)),
    [teamMembers],
  );

  return {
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
  };
}
