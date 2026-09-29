import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { UserAvatar } from '@/components/common/user-avatar';
import { getRoleLabels } from '../../workspace-member-shared';
import type { WorkspaceMember } from '../../workspace-member-shared';
import type { Team } from './team-card-helpers';

interface TeamMembersDialogProps {
  viewTeam: Team | null;
  onClose: () => void;
  loadingMembers: boolean;
  teamMembers: WorkspaceMember[];
  allMembers: WorkspaceMember[];
  teamMemberIds: Set<string>;
  addingMember: string | null;
  onAddMember: (memberId: string) => void;
  onRemoveMember: (memberId: string) => void;
}

export function TeamMembersDialog({
  viewTeam,
  onClose,
  loadingMembers,
  teamMembers,
  allMembers,
  teamMemberIds,
  addingMember,
  onAddMember,
  onRemoveMember,
}: TeamMembersDialogProps) {
  const { t } = useTranslation();
  const roleLabels = getRoleLabels(t);
  const availableMembers = allMembers.filter((m) => !teamMemberIds.has(m.id));

  return (
    <Dialog open={!!viewTeam} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t('workspace.teams.membersDialog.title', { name: viewTeam?.name })}</DialogTitle>
        </DialogHeader>
        {loadingMembers ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            {t('workspace.teams.membersDialog.loading')}
          </p>
        ) : (
          <div className="space-y-4">
            <div>
              <h4 className="text-sm font-medium mb-2">{t('workspace.teams.membersDialog.currentMembersTitle')}</h4>
              {teamMembers.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {t('workspace.teams.membersDialog.noMembers')}
                </p>
              ) : (
                <div className="space-y-2">
                  {teamMembers.map((member) => (
                    <div
                      key={member.id}
                      className="flex items-center justify-between rounded-lg border p-3"
                    >
                      <div className="flex items-center gap-3">
                        <UserAvatar
                          src={member.user_avatar_url}
                          name={member.user_name}
                          phone={member.user_phone}
                          size="sm"
                        />
                        <div>
                          <p className="text-sm font-medium">
                            {member.user_name || member.user_phone}
                          </p>
                          {member.user_name && (
                            <p className="text-xs text-muted-foreground">
                              {member.user_phone}
                            </p>
                          )}
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        mode="icon"
                        className="size-7 text-destructive hover:text-destructive"
                        onClick={() => onRemoveMember(member.id)}
                        disabled={addingMember === member.id}
                      >
                        <X className="size-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {availableMembers.length > 0 && (
              <div>
                <h4 className="text-sm font-medium mb-2">{t('workspace.teams.membersDialog.addFromWorkspaceTitle')}</h4>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {availableMembers.map((member) => (
                    <div
                      key={member.id}
                      className="flex items-center justify-between rounded-lg border p-3"
                    >
                      <div className="flex items-center gap-3">
                        <UserAvatar
                          src={member.user_avatar_url}
                          name={member.user_name}
                          phone={member.user_phone}
                          size="sm"
                        />
                        <div>
                          <p className="text-sm">{member.user_name || member.user_phone}</p>
                          <Badge variant="secondary" className="text-xs mt-0.5">
                            {roleLabels[member.role] ?? member.role}
                          </Badge>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onAddMember(member.id)}
                        disabled={addingMember === member.id}
                      >
                        {addingMember === member.id ? t('workspace.teams.membersDialog.adding') : t('workspace.teams.membersDialog.add')}
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t('workspace.teams.membersDialog.close')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
