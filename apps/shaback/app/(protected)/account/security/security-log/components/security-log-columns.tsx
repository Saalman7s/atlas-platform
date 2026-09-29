'use client';

import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ColumnDef } from '@tanstack/react-table';
import { Badge } from '@/components/ui/badge';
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
import { IData } from './security-log-shared';

export function useSecurityLogColumns() {
  const { t } = useTranslation();

  return useMemo<ColumnDef<IData>[]>(
    () => [
      {
        id: 'id',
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
        id: 'timestamp',
        accessorFn: (row) => row.timestamp,
        header: ({ column }) => (
          <DataGridColumnHeader
            title={t('account.security.log.columns.timestamp')}
            column={column}
          />
        ),
        cell: ({ row }) => (
          <span className="text-secondary-foreground font-normal">
            {row.original.timestamp}
          </span>
        ),
        enableSorting: true,
        size: 180,
        meta: {
          cellClassName: '',
        },
      },
      {
        id: 'eventType',
        accessorFn: (row) => row.eventType.label,
        header: ({ column }) => (
          <DataGridColumnHeader
            title={t('account.security.log.columns.eventType')}
            column={column}
          />
        ),
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            {row.original.eventType.icon}
            <span className="leading-none font-semibold text-secondary-foreground">
              {row.original.eventType.label}
            </span>
          </div>
        ),
        enableSorting: true,
        size: 180,
        meta: {
          cellClassName: '',
        },
      },
      {
        id: 'actionTaken',
        accessorFn: (row) => row.actionTaken,
        header: ({ column }) => (
          <DataGridColumnHeader
            title={t('account.security.log.columns.actionTaken')}
            column={column}
          />
        ),
        cell: ({ row }) => (
          <span className="text-secondary-foreground font-normal">
            {row.original.actionTaken}
          </span>
        ),
        enableSorting: true,
        size: 200,
        meta: {
          cellClassName: '',
        },
      },
      {
        id: 'sourceIp',
        accessorFn: (row) => row.sourceIp,
        header: ({ column }) => (
          <DataGridColumnHeader
            title={t('account.security.log.columns.sourceIp')}
            column={column}
          />
        ),
        cell: ({ row }) => (
          <span className="text-secondary-foreground font-mono font-normal">
            {row.original.sourceIp}
          </span>
        ),
        enableSorting: true,
        size: 140,
        meta: {
          cellClassName: '',
        },
      },
      {
        id: 'device',
        accessorFn: (row) => row.device.name,
        header: ({ column }) => (
          <DataGridColumnHeader
            title={t('account.security.log.columns.device')}
            column={column}
          />
        ),
        cell: ({ row }) => {
          const device = row.original.device;
          return (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="flex items-center gap-2.5 cursor-help">
                    {device.icon}
                    <div className="flex flex-col">
                      <span className="text-sm font-medium text-secondary-foreground">
                        {device.name}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {device.browser}
                      </span>
                    </div>
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs">{device.browser}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          );
        },
        enableSorting: true,
        size: 200,
        meta: {
          cellClassName: '',
        },
      },
      {
        id: 'severity',
        accessorFn: (row) => row.severity.label,
        header: ({ column }) => (
          <DataGridColumnHeader
            title={t('account.security.log.columns.severity')}
            column={column}
          />
        ),
        cell: ({ row }) => (
          <Badge variant={row.original.severity.variant} size="sm">
            {row.original.severity.label}
          </Badge>
        ),
        enableSorting: true,
        size: 100,
        meta: {
          cellClassName: '',
        },
      },
    ],
    [t],
  );
}
