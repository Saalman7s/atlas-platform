'use client';

import { useMemo, useState } from 'react';
import { useWorkspaceStore } from '@/store/workspaceStore';
import { CreateGroupCard } from './create-group-card';
import { ChannelGroupsListCard } from './channel-groups-list-card';
import { RenameGroupDialog } from './rename-group-dialog';
import { AssignChannelsDialog } from './assign-channels-dialog';
import { BaseHashtagsDialog } from './base-hashtags-dialog';
import { SignatureSettingsDialog } from './signature-settings-dialog';
import type { ChannelGroup } from './use-channel-groups';
import {
  useChannelGroups,
  useCreateChannelGroup,
  useDeleteChannelGroup,
  useRenameChannelGroup,
  useSetChannelGroupBaseHashtags,
  useSetChannelGroupChannels,
  useUpdateChannelGroupSignature,
  useWorkspaceChannelsForGroups,
} from './use-channel-groups';

export function ChannelGroupsContent() {
  const activeWorkspaceId = useWorkspaceStore((state) => state.activeWorkspaceId);

  const { data: groups = [], isLoading } = useChannelGroups(activeWorkspaceId);
  const { data: channels = [] } = useWorkspaceChannelsForGroups(activeWorkspaceId);

  const createGroup = useCreateChannelGroup(activeWorkspaceId);
  const renameGroup = useRenameChannelGroup(activeWorkspaceId);
  const setGroupChannels = useSetChannelGroupChannels(activeWorkspaceId);
  const setGroupBaseHashtags = useSetChannelGroupBaseHashtags(activeWorkspaceId);
  const updateGroupSignature = useUpdateChannelGroupSignature(activeWorkspaceId);
  const deleteGroup = useDeleteChannelGroup(activeWorkspaceId);

  const [renamingGroup, setRenamingGroup] = useState<ChannelGroup | null>(null);
  const [assigningGroup, setAssigningGroup] = useState<ChannelGroup | null>(null);
  const [editingHashtagsGroup, setEditingHashtagsGroup] = useState<ChannelGroup | null>(null);
  const [editingSignatureGroup, setEditingSignatureGroup] = useState<ChannelGroup | null>(null);

  const currentGroupNameByChannelId = useMemo(() => {
    const map: Record<string, string> = {};
    for (const group of groups) {
      for (const channel of group.channels) {
        map[channel.id] = group.name;
      }
    }
    return map;
  }, [groups]);

  return (
    <div className="grid gap-6 lg:gap-7.5">
      <CreateGroupCard
        isSubmitting={createGroup.isPending}
        onCreate={(name) => createGroup.mutate(name)}
      />

      <ChannelGroupsListCard
        groups={groups}
        isLoading={isLoading}
        onRename={setRenamingGroup}
        onAssignChannels={setAssigningGroup}
        onEditBaseHashtags={setEditingHashtagsGroup}
        onEditSignature={setEditingSignatureGroup}
        onDelete={(groupId) => deleteGroup.mutate(groupId)}
      />

      <RenameGroupDialog
        group={renamingGroup}
        isSubmitting={renameGroup.isPending}
        onOpenChange={(open) => !open && setRenamingGroup(null)}
        onSubmit={(name) => {
          if (!renamingGroup) return;
          renameGroup.mutate(
            { groupId: renamingGroup.id, name },
            { onSuccess: () => setRenamingGroup(null) },
          );
        }}
      />

      <AssignChannelsDialog
        group={assigningGroup}
        channels={channels}
        currentGroupNameByChannelId={currentGroupNameByChannelId}
        isSubmitting={setGroupChannels.isPending}
        onOpenChange={(open) => !open && setAssigningGroup(null)}
        onSubmit={(channelIds) => {
          if (!assigningGroup) return;
          setGroupChannels.mutate(
            { groupId: assigningGroup.id, channelIds },
            { onSuccess: () => setAssigningGroup(null) },
          );
        }}
      />

      <BaseHashtagsDialog
        group={editingHashtagsGroup}
        isSubmitting={setGroupBaseHashtags.isPending}
        onOpenChange={(open) => !open && setEditingHashtagsGroup(null)}
        onSubmit={(hashtags) => {
          if (!editingHashtagsGroup) return;
          setGroupBaseHashtags.mutate(
            { groupId: editingHashtagsGroup.id, hashtags },
            { onSuccess: () => setEditingHashtagsGroup(null) },
          );
        }}
      />

      <SignatureSettingsDialog
        group={editingSignatureGroup}
        workspaceId={activeWorkspaceId}
        isSubmitting={updateGroupSignature.isPending}
        onOpenChange={(open) => !open && setEditingSignatureGroup(null)}
        onSubmit={(signatureSettings) => {
          if (!editingSignatureGroup) return;
          updateGroupSignature.mutate(
            { groupId: editingSignatureGroup.id, signatureSettings },
            { onSuccess: () => setEditingSignatureGroup(null) },
          );
        }}
      />
    </div>
  );
}
