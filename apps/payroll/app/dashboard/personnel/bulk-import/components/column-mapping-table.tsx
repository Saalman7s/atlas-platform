// Source: apps/etebar/app/dashboard/personnel/bulk-import/components/column-mapping-table.tsx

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'

interface ColumnMappingTableProps {
  columns: DetectedColumn[]
  mappings: Record<number, string>
  onMappingChange: (columnIndex: number, dbField: string) => void
  fields: Array<{ value: string; label: string; required?: boolean }>
}

export function ColumnMappingTable({
  columns,
  mappings,
  onMappingChange,
  fields
}: ColumnMappingTableProps) {
  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[200px]">ستون اکسل</TableHead>
            <TableHead className="w-[120px]">نوع داده</TableHead>
            <TableHead className="w-[250px]">نمونه مقادیر</TableHead>
            <TableHead>نگاشت به فیلد</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {columns.map((column) => (
            <TableRow key={column.columnIndex}>
              <TableCell className="font-medium">
                {column.excelHeader}
              </TableCell>
              <TableCell>
                <Badge variant="outline">{column.type}</Badge>
              </TableCell>
              <TableCell>
                <div className="text-sm text-muted-foreground">
                  {column.sampleValues.slice(0, 2).map((val, idx) => (
                    <div key={idx}>{String(val)}</div>
                  ))}
                </div>
              </TableCell>
              <TableCell>
                <Select
                  value={mappings[column.columnIndex] || '__SKIP__'}
                  onValueChange={(value) =>
                    onMappingChange(column.columnIndex, value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="انتخاب فیلد" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__SKIP__">
                      رد شود (Skip)
                    </SelectItem>
                    {fields.map((field) => (
                      <SelectItem key={field.value} value={field.value}>
                        {field.label}
                        {field.required && (
                          <span className="text-destructive"> *</span>
                        )}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
