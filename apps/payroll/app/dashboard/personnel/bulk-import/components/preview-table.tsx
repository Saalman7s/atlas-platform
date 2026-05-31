// Source: apps/etebar/app/dashboard/personnel/bulk-import/components/preview-table.tsx

'use client'

import { DetectedColumn } from '@atlas/excel-import'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

interface PreviewTableProps {
  columns: DetectedColumn[]
  sampleRows: any[][]
  mappings: Record<number, string>
  fields: Array<{ value: string; label: string }>
}

export function PreviewTable({ columns, sampleRows, mappings, fields }: PreviewTableProps) {
  // فقط ستون‌هایی که نگاشت شده‌اند را نمایش می‌دهیم
  const mappedColumns = columns.filter(
    (col) => mappings[col.columnIndex] && mappings[col.columnIndex] !== '__SKIP__'
  )

  return (
    <div className="border border-border rounded-lg overflow-auto max-h-[400px]">
      <Table>
        <TableHeader>
          <TableRow>
            {mappedColumns.map((column) => {
              const dbField = mappings[column.columnIndex]
              const field = fields.find((f) => f.value === dbField)
              return (
                <TableHead key={column.columnIndex} className="min-w-[150px]">
                  {field?.label || dbField}
                </TableHead>
              )
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {sampleRows.map((row, rowIndex) => (
            <TableRow key={rowIndex}>
              {mappedColumns.map((column) => {
                const value = row[column.columnIndex]
                return (
                  <TableCell key={column.columnIndex} className="text-sm">
                    {value !== null && value !== undefined ? String(value) : '-'}
                  </TableCell>
                )
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
