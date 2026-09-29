'use client';

import { Fragment, use, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { api } from '@/lib/axios';
import { useAccessStore } from '@/store/accessStore';
import { UserHero } from '@/app/components/partials/common/user-hero';
import { UserAvatar } from '@/components/common/user-avatar';
import { Container } from '@/components/common/container';
import { Alert, AlertIcon, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { Building2, Briefcase, Users } from 'lucide-react';
import { RiErrorWarningFill } from '@remixicon/react';
import { PageNavbar } from './components';

interface WorkspaceDetail {
  id: string;
  name: string;
  slug: string;
  type: 'personal' | 'team' | 'organization';
  description: string | null;
  logo_url: string | null;
  owner_id: string;
  owner: {
    id: string;
    phone: string;
    full_name: string | null;
    email: string | null;
    avatar_url: string | null;
  };
  subscription_plan_id: string | null;
  subscription: {
    id: string;
    plan: {
      id: string;
      name: string;
      slug: string;
    };
    status: string;
    started_at: string;
    expires_at: string | null;
  } | null;
  created_at: string;
  updated_at: string;
}

function getWorkspaceTypeLabels(t: TFunction): Record<string, string> {
  return {
    personal: t('admin.plans.workspaceTypes.personal'),
    team: t('admin.plans.workspaceTypes.team'),
    organization: t('admin.plans.workspaceTypes.organization'),
  };
}

export default function WorkspaceDetailLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ workspaceId: string }>;
}) {
  const { t } = useTranslation();
  const { workspaceId } = use(params);
  const permissions = useAccessStore((state) => state.permissions);
  const fetchAccess = useAccessStore((state) => state.fetchAccess);

  const [workspace, setWorkspace] = useState<WorkspaceDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const canRead = permissions.includes('users.read');

  useEffect(() => {
    fetchAccess();
  }, [fetchAccess]);

  useEffect(() => {
    if (!canRead) return;

    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const workspaceRes = await api.get<WorkspaceDetail>(
          `/api/v1/admin/workspaces/${workspaceId}`
        );
        setWorkspace(workspaceRes.data);
      } catch (err: unknown) {
        const message =
          (err as { response?: { data?: { detail?: string } } })?.response?.data
            ?.detail || t('admin.workspaceDetail.fetchError');
        setError(message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [workspaceId, canRead, t]);

  if (!canRead) {
    return (
      <Alert variant="destructive">
        <AlertIcon>
          <RiErrorWarningFill />
        </AlertIcon>
        <AlertTitle>{t('admin.workspaces.noAccess')}</AlertTitle>
      </Alert>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-48 w-full" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  if (error || !workspace) {
    return (
      <Alert variant="destructive">
        <AlertIcon>
          <RiErrorWarningFill />
        </AlertIcon>
        <AlertTitle>{error || t('admin.workspaceDetail.notFound')}</AlertTitle>
      </Alert>
    );
  }

  const displayName = workspace.owner.full_name || workspace.owner.phone;
  const avatarUrl = workspace.logo_url || workspace.owner.avatar_url;

  return (
    <Fragment>
      {/* Hero Section */}
      <UserHero
        name={workspace.name}
        image={
          <UserAvatar
            src={avatarUrl || undefined}
            name={workspace.name}
            phone={workspace.slug}
            size="xl"
            showIcon={true}
            className="border-[3px] border-success"
          />
        }
        info={[
          { label: getWorkspaceTypeLabels(t)[workspace.type], icon: Building2 },
          { label: workspace.slug, icon: Briefcase },
          { label: t('admin.workspaceDetail.ownerLabel', { name: displayName }), icon: Users },
        ]}
      />

      {/* Navigation Bar */}
      <PageNavbar workspaceId={workspaceId} />

      {/* Content */}
      <Container>{children}</Container>
    </Fragment>
  );
}
