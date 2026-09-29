'use client';

import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatDate } from '@/lib/helpers';

interface WorkspaceInfoProps {
  type: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

function getWorkspaceTypeLabels(t: TFunction): Record<string, string> {
  return {
    personal: t('admin.plans.workspaceTypes.personal'),
    team: t('admin.plans.workspaceTypes.team'),
    organization: t('admin.plans.workspaceTypes.organization'),
  };
}

export function WorkspaceInfo({ type, description, createdAt, updatedAt }: WorkspaceInfoProps) {
  const { t } = useTranslation();
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('admin.workspaceDetail.workspaceInfo.title')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <span className="text-sm text-muted-foreground">{t('admin.workspaces.table.type')}:</span>
          <div className="mt-1">
            <Badge variant="outline">{getWorkspaceTypeLabels(t)[type]}</Badge>
          </div>
        </div>
        {description && (
          <div>
            <span className="text-sm text-muted-foreground">{t('admin.roles.descriptionLabel')}:</span>
            <p className="mt-1 text-sm">{description}</p>
          </div>
        )}
        <div>
          <span className="text-sm text-muted-foreground">{t('admin.workspaces.table.createdAt')}:</span>
          <p className="mt-1 text-sm">{formatDate(createdAt)}</p>
        </div>
        <div>
          <span className="text-sm text-muted-foreground">{t('admin.workspaceDetail.workspaceInfo.lastUpdated')}:</span>
          <p className="mt-1 text-sm">{formatDate(updatedAt)}</p>
        </div>
      </CardContent>
    </Card>
  );
}
