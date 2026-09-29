'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useWorkspaceCapabilities } from '@/hooks/use-workspace-capabilities';
import { WorkspaceType } from '@/types';
import { appToast } from '@/components/common/app-toast';

interface WorkspaceAccessGuardProps {
  children: React.ReactNode;
  requiredTypes: WorkspaceType[];
  redirectTo?: string;
}

/**
 * Guard component that restricts access to workspace pages based on workspace type.
 * 
 * Usage:
 * - Personal workspace: Cannot access /workspace/members or /workspace/teams
 * - Team workspace: Can access /workspace/members but NOT /workspace/teams
 * - Organization workspace: Can access both /workspace/members and /workspace/teams
 */
export function WorkspaceAccessGuard({
  children,
  requiredTypes,
  redirectTo = '/workspace/all',
}: WorkspaceAccessGuardProps) {
  const router = useRouter();
  const { canAccess, activeWorkspaceType, activeWorkspaceId } = useWorkspaceCapabilities();
  const hasRedirected = useRef(false);

  useEffect(() => {
    // Prevent multiple redirects
    if (hasRedirected.current) {
      return;
    }

    // If no active workspace, redirect
    if (!activeWorkspaceType || !activeWorkspaceId) {
      appToast({
        title: 'محیط کاری فعالی یافت نشد',
        description: 'لطفاً یک محیط کاری انتخاب کنید.',
        variant: 'warning',
        duration: 4000,
      });
      hasRedirected.current = true;
      router.replace(redirectTo);
      return;
    }

    // Check if current workspace type has access
    if (!canAccess(requiredTypes)) {
      const editPath = `/workspace/${activeWorkspaceId}/edit`;
      
      appToast({
        title: 'دسترسی محدود',
        description: 'این صفحه در محیط کاری فعلی شما در دسترس نیست. برای دسترسی، محیط کاری خود را ارتقا دهید.',
        variant: 'warning',
        duration: 5000,
        actionLabel: 'ارتقای محیط کاری',
        actionHref: editPath,
      });
      
      hasRedirected.current = true;
      router.replace(redirectTo);
    }
  }, [activeWorkspaceType, activeWorkspaceId, canAccess, requiredTypes, redirectTo, router]);

  // Only render children if access is granted
  if (!activeWorkspaceType || !canAccess(requiredTypes)) {
    return null;
  }

  return <>{children}</>;
}
