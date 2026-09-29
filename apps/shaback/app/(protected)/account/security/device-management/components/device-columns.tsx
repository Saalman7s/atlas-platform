'use client';

import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ColumnDef } from '@tanstack/react-table';
import { Info, SquarePen, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header';
import {
  DataGridTableRowSelect,
  DataGridTableRowSelectAll,
} from '@/components/ui/data-grid-table';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { DeviceInfo, IData } from './device-shared';

interface UseDeviceColumnsOptions {
  onEditClick: (device: IData) => void;
  onDelete: (deviceId: string, deviceName: string) => void;
}

export function useDeviceColumns({
  onEditClick,
  onDelete,
}: UseDeviceColumnsOptions) {
  const { t } = useTranslation();

  return useMemo<ColumnDef<IData>[]>(
    () => [
      {
        accessorKey: 'id',
        accessorFn: (row) => row.id,
        header: () => <DataGridTableRowSelectAll />,
        cell: ({ row }) => <DataGridTableRowSelect row={row} />,
        enableSorting: false,
        enableHiding: false,
        enableResizing: false,
        size: 51,
        meta: {
          cellClassName: '',
        },
      },
      {
        id: 'device',
        accessorFn: (row) => row.device,
        header: ({ column }) => (
          <DataGridColumnHeader
            title={t('account.security.deviceManagement.columns.device')}
            column={column}
          />
        ),
        cell: (info) => {
          const device = info.row.original.device;
          const customName = info.row.original.customName;
          const isCurrent = info.row.original.isCurrent;
          return (
            <div className="flex items-center gap-4">
              {device.icon}
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-2">
                  <span className="leading-none font-medium text-sm text-mono">
                    {customName || device.name}
                  </span>
                  {isCurrent && (
                    <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded">
                      {t('account.security.deviceManagement.currentBadge')}
                    </span>
                  )}
                </div>
                <span className="text-sm text-secondary-foreground font-normal">
                  {device.browser}
                </span>
              </div>
            </div>
          );
        },
        enableSorting: true,
        size: 250,
        meta: {
          cellClassName: '',
        },
        filterFn: (row, columnId, filterValue) => {
          const device = row.getValue(columnId) as DeviceInfo;
          const filterLower = filterValue.toLowerCase();
          return (
            device.name.toLowerCase().includes(filterLower) ||
            device.browser.toLowerCase().includes(filterLower)
          );
        },
      },
      {
        id: 'ipAddress',
        accessorFn: (row) => row.ipAddress,
        header: ({ column }) => (
          <DataGridColumnHeader
            title={t('account.security.deviceManagement.columns.ipAddress')}
            column={column}
          />
        ),
        cell: (info) => (
          <span className="text-sm text-foreground font-normal">
            {info.row.original.ipAddress}
          </span>
        ),
        enableSorting: true,
        size: 165,
        meta: {
          cellClassName: '',
        },
      },
      {
        id: 'location',
        accessorFn: (row) => row.location,
        header: ({ column }) => (
          <DataGridColumnHeader
            title={t('account.security.deviceManagement.columns.location')}
            column={column}
          />
        ),
        cell: (info) => (
          <span className="text-sm text-foreground font-normal">
            {info.row.original.location}
          </span>
        ),
        enableSorting: true,
        size: 165,
        meta: {
          cellClassName: '',
        },
      },
      {
        id: 'added',
        accessorFn: (row) => row.added,
        header: ({ column }) => (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="flex items-center gap-2">
                  <Info className="h-4 w-4" />
                  <DataGridColumnHeader
                    title={t('account.security.deviceManagement.columns.added')}
                    visibility={true}
                    column={column}
                  />
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <p>{t('account.security.deviceManagement.columns.addedTooltip')}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        ),
        cell: (info) => (
          <span className="text-sm text-foreground font-normal">
            {info.row.original.added}
          </span>
        ),
        enableSorting: true,
        size: 165,
        meta: {
          cellClassName: '',
        },
      },
      {
        id: 'lastSession',
        accessorFn: (row) => row.lastSession,
        header: ({ column }) => (
          <DataGridColumnHeader
            title={t('account.security.deviceManagement.columns.lastSession')}
            column={column}
          />
        ),
        cell: (info) => (
          <span className="text-sm text-foreground font-normal">
            {info.row.original.lastSession}
          </span>
        ),
        enableSorting: true,
        size: 165,
        meta: {
          cellClassName: '',
        },
      },
      {
        id: 'edit',
        header: () => '',
        cell: ({ row }) => (
          <Button variant="ghost" onClick={() => onEditClick(row.original)}>
            <SquarePen />
          </Button>
        ),
        enableSorting: false,
        size: 70,
        meta: {
          headerClassName: '',
        },
      },
      {
        id: 'trash',
        header: () => '',
        cell: ({ row }) => {
          const isCurrent = row.original.isCurrent;
          return (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span>
                    <Button
                      variant="ghost"
                      disabled={isCurrent}
                      onClick={() =>
                        !isCurrent &&
                        onDelete(
                          row.original.id,
                          row.original.customName || row.original.device.name,
                        )
                      }
                    >
                      <Trash2 />
                    </Button>
                  </span>
                </TooltipTrigger>
                {isCurrent && (
                  <TooltipContent>
                    <p>{t('account.security.deviceManagement.cannotRevokeCurrent')}</p>
                  </TooltipContent>
                )}
              </Tooltip>
            </TooltipProvider>
          );
        },
        enableSorting: false,
        size: 70,
        meta: {
          headerClassName: '',
        },
      },
    ],
    [onEditClick, onDelete, t],
  );
}
