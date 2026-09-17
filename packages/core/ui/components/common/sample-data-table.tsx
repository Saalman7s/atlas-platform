'use client';

// جدول «داده‌ی نمونه» یکدست — همان الگوی کارت واحد بازار (Card + CardHeader + CardTable +
// DataGridTable، مثل apps/bazaar/app/(protected)/expenses/components/expense-list.tsx)
// اما بدون واکشی/صفحه‌بندی سرور، چون داده‌ی نمونه‌ی صفحات ComingSoon همیشه ثابت و کوچک است.
// قاعده‌ی ۰ AGENT_TEMPLATE: جنریک روی نوع ردیف، بدون منطق تجاری مخصوص یک اپ.
import { type ReactNode } from 'react';
import { type ColumnDef, getCoreRowModel, useReactTable } from '@tanstack/react-table';
import { Card, CardHeader, CardHeading, CardTable } from '../ui/card';
import { DataGrid } from '../ui/data-grid';
import { DataGridTable } from '../ui/data-grid-table';
import { ScrollArea, ScrollBar } from '../ui/scroll-area';

export interface SampleDataTableProps<TData extends object> {
  title: string;
  data: TData[];
  columns: ColumnDef<TData>[];
  /** فقط اگر جدول روی موبایل سنگین است بده — همان‌جا `lg:hidden grid` رندر می‌شود */
  mobileCard?: (row: TData, index: number) => ReactNode;
  className?: string;
}

export function SampleDataTable<TData extends object>({
  title,
  data,
  columns,
  mobileCard,
  className,
}: SampleDataTableProps<TData>) {
  const table = useReactTable({ data, columns, getCoreRowModel: getCoreRowModel() });
  const rows = table.getRowModel().rows;

  return (
    <DataGrid table={table} recordCount={data.length} isLoading={false} tableLayout={{ cellBorder: true }}>
      <Card className={className}>
        <CardHeader>
          <CardHeading>{title}</CardHeading>
        </CardHeader>
        <CardTable className={mobileCard ? 'hidden lg:grid' : 'grid'}>
          <ScrollArea>
            <DataGridTable />
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </CardTable>
        {mobileCard && (
          <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-4 p-4">
            {rows.map((row, index) => mobileCard(row.original, index))}
          </div>
        )}
      </Card>
    </DataGrid>
  );
}
