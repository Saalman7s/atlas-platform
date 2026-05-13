// Source: Custom component for column mapping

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
  dbFields: Array<{ value: string; label: string; required?: boolean }>
}

export function ColumnMappingTable({
  columns,
  mappings,
  onMappingChange,
  dbFields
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
                <Badge variant="secondary" className="text-xs">
                  {column.type === 'string' && 'متن'}
                  {column.type === 'number' && 'عدد'}
                  {column.type === 'date' && 'تاریخ'}
                  {column.type === 'boolean' && 'بولین'}
                </Badge>
              </TableCell>
              <TableCell>
                <div className="text-xs text-muted-foreground truncate max-w-[200px]">
                  {column.sampleValues.slice(0, 2).join(', ')}
                </div>
              </TableCell>
              <TableCell>
                <Select
                  value={mappings[column.columnIndex] || ''}
                  onValueChange={(value) =>
                    onMappingChange(column.columnIndex, value)
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="انتخاب فیلد..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__SKIP__">بدون نگاشت</SelectItem>
                    {dbFields.map((field) => (
                      <SelectItem key={field.value} value={field.value}>
                        {field.label}
                        {field.required && (
                          <span className="text-destructive me-1">*</span>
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
