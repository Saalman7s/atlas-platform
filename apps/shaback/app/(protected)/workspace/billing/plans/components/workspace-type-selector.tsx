'use client';

import { useTranslation } from 'react-i18next';
import type { WorkspaceType } from '@/types';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { toWorkspaceTypeLabel } from '@/app/(protected)/workspace/billing/shared/billing-utils';

const TYPES: WorkspaceType[] = ['personal', 'team', 'organization'];

interface WorkspaceTypeSelectorProps {
  value: WorkspaceType;
  onChange: (value: WorkspaceType) => void;
  currentType?: WorkspaceType | null;
}

export function WorkspaceTypeSelector({ value, onChange, currentType }: WorkspaceTypeSelectorProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col items-center gap-2">
      <ToggleGroup
        type="single"
        variant="outline"
        value={value}
        onValueChange={(v) => v && onChange(v as WorkspaceType)}
      >
        {TYPES.map((type) => (
          <ToggleGroupItem key={type} value={type} className="px-4">
            {toWorkspaceTypeLabel(type, t)}
            {currentType === type && (
              <span className="ms-1.5 size-1.5 rounded-full bg-primary" />
            )}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      {currentType && currentType !== value && (
        <p className="text-xs text-muted-foreground">
          {t('workspace.billing.plans.typeSelector.currentTypeNotice', {
            type: toWorkspaceTypeLabel(currentType, t),
          })}
        </p>
      )}
    </div>
  );
}
