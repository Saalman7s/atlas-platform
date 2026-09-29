'use client';

import { ReactNode, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { useIsMobile } from '@/hooks/use-mobile';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SheetBody } from '@/components/ui/sheet';
import { AdaptiveSheet } from '@/components/common/adaptive-sheet';
import { useWorkspaceStore } from '@/store/workspaceStore';
import type { Workspace } from '@/types';
import { Building2, CheckCircle2, Plus, Settings2, User, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const WORKSPACE_TYPE_META: Record<
  Workspace['type'],
  { label: string; icon: LucideIcon; bg: string; text: string }
> = {
  personal: { label: 'شخصی', icon: User, bg: 'bg-zinc-500/10', text: 'text-zinc-500' },
  team: { label: 'تیمی', icon: Users, bg: 'bg-blue-500/10', text: 'text-blue-500' },
  organization: { label: 'سازمانی', icon: Building2, bg: 'bg-violet-500/10', text: 'text-violet-500' },
};

function getWorkspaceMeta(workspace?: Workspace) {
  return WORKSPACE_TYPE_META[workspace?.type ?? 'personal'] ?? WORKSPACE_TYPE_META.personal;
}

function WorkspaceTile({
  workspace,
  isActive,
  showType,
  onSelect,
}: {
  workspace: Workspace;
  isActive: boolean;
  showType: boolean;
  onSelect: () => void;
}) {
  const meta = getWorkspaceMeta(workspace);
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'group flex w-full items-center gap-3 rounded-xl border p-2.5 text-start transition-colors',
        isActive
          ? 'border-primary/30 bg-primary/5'
          : 'border-transparent hover:border-border hover:bg-accent/60',
      )}
    >
      {workspace.logo_url ? (
        <img
          src={workspace.logo_url}
          alt={workspace.name}
          className="size-10 shrink-0 rounded-xl object-cover"
        />
      ) : (
        <span
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-xl',
            meta.bg,
          )}
        >
          <meta.icon className={cn('size-5', meta.text)} />
        </span>
      )}
      <span className="flex min-w-0 grow flex-col">
        <span className="truncate text-sm font-semibold text-mono">{workspace.name}</span>
        {showType && (
          <span className="truncate text-xs text-muted-foreground">{meta.label}</span>
        )}
      </span>
      {isActive ? (
        <CheckCircle2 className="size-5 shrink-0 text-primary" />
      ) : (
        <span className="size-5 shrink-0 rounded-full border-2 border-border transition-colors group-hover:border-muted-foreground/40" />
      )}
    </button>
  );
}

export function DropdownMenuApps({ trigger }: { trigger: ReactNode }) {
  const { t } = useTranslation();
  const isMobile = useIsMobile();
  const [mobileOpen, setMobileOpen] = useState(false);
  const workspaces = useWorkspaceStore((state) => state.workspaces);
  const activeWorkspaceId = useWorkspaceStore((state) => state.activeWorkspaceId);
  const isLoading = useWorkspaceStore((state) => state.isLoading);
  const error = useWorkspaceStore((state) => state.error);
  const fetchWorkspaces = useWorkspaceStore((state) => state.fetchWorkspaces);
  const setActiveWorkspace = useWorkspaceStore((state) => state.setActiveWorkspace);

  useEffect(() => {
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  const currentWorkspace = useMemo(
    () => workspaces.find((workspace) => workspace.id === activeWorkspaceId),
    [workspaces, activeWorkspaceId],
  );
  const currentMeta = getWorkspaceMeta(currentWorkspace);
  const showType = workspaces.length > 1;

  const heroCard = (
    <div className="flex items-center gap-3 rounded-xl bg-muted/40 p-3">
      {currentWorkspace?.logo_url ? (
        <img
          src={currentWorkspace.logo_url}
          alt={currentWorkspace.name}
          className="size-11 shrink-0 rounded-xl object-cover"
        />
      ) : (
        <span className={cn('flex size-11 shrink-0 items-center justify-center rounded-xl', currentMeta.bg)}>
          <currentMeta.icon className={cn('size-5.5', currentMeta.text)} />
        </span>
      )}
      <div className="flex min-w-0 grow flex-col">
        <span className="text-xs font-medium text-muted-foreground">
          {t('topbar.workspace.current')}
        </span>
        <span className="truncate text-sm font-semibold text-mono">
          {currentWorkspace?.name ?? 'محیط کاری انتخاب نشده'}
        </span>
      </div>
      <Badge variant="primary" appearance="light" size="sm" className="shrink-0">
        {t('topbar.workspace.active')}
      </Badge>
    </div>
  );

  const listBody = (
    <div className="flex flex-col gap-1">
      {isLoading && (
        <div className="px-2 py-2 text-sm text-muted-foreground">در حال بارگذاری...</div>
      )}
      {!isLoading && error && (
        <div className="px-2 py-2 text-sm text-destructive">{error}</div>
      )}
      {!isLoading &&
        !error &&
        workspaces
          .filter((workspace) => workspace.id !== activeWorkspaceId)
          .map((workspace) => (
            <WorkspaceTile
              key={workspace.id}
              workspace={workspace}
              isActive={false}
              showType={showType}
              onSelect={() => {
                setActiveWorkspace(workspace.id);
                setMobileOpen(false);
              }}
            />
          ))}
      <Link
        href="/workspace/create"
        className="flex w-full items-center gap-3 rounded-xl border border-dashed border-border p-2.5 text-start text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent">
          <Plus className="size-5" />
        </span>
        <span className="text-sm font-semibold">{t('topbar.workspace.create')}</span>
      </Link>
    </div>
  );

  const manageLink = (
    <Link
      href="/workspace/all"
      className="flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
    >
      <Settings2 className="size-4" />
      {t('topbar.workspace.manage')}
    </Link>
  );

  if (isMobile) {
    return (
      <AdaptiveSheet
        trigger={trigger}
        open={mobileOpen}
        onOpenChange={setMobileOpen}
        title={t('topbar.workspace.switcher')}
        desktopClassName="sm:w-[420px]"
      >
        <div className="p-3 pt-3">{heroCard}</div>
        <SheetBody className="grow overflow-y-auto px-3 py-0">
          <div className="pb-1.5 text-xs font-medium text-muted-foreground">
            همه محیط‌های کاری
          </div>
          {listBody}
        </SheetBody>
        <div className="border-t border-border p-3">{manageLink}</div>
      </AdaptiveSheet>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent className="w-80 p-3" side="bottom" align="end">
        {heroCard}
        <div className="pt-3 pb-1.5 text-xs font-medium text-muted-foreground">
          {t('topbar.workspace.switcher')}
        </div>
        {listBody}
        <div className="mt-2 border-t border-border pt-2">{manageLink}</div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
