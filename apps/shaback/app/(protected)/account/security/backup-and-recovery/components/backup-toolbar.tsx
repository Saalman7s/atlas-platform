'use client';

import { useTranslation } from 'react-i18next';
import { Settings2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CardToolbar } from '@/components/ui/card';
import { useDataGrid } from '@/components/ui/data-grid';
import { DataGridColumnVisibility } from '@/components/ui/data-grid-column-visibility';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

export function BackupToolbar() {
  const { t } = useTranslation();
  const { table } = useDataGrid();

  return (
    <CardToolbar>
      <div className="flex flex-wrap items-center gap-2.5">
        <Label htmlFor="auto-update" className="text-sm">
          {t('account.security.backup.cloudSync')}
        </Label>
        <Switch size="sm" id="auto-update" defaultChecked />
      </div>
      <DataGridColumnVisibility
        table={table}
        trigger={
          <Button variant="outline">
            <Settings2 />
            {t('account.security.backup.columnsButton')}
          </Button>
        }
      />
    </CardToolbar>
  );
}
