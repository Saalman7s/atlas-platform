// Source: Custom component for data preview

'use client'

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

interface PreviewTableProps {
  headers: string[]
  rows: any[][]
  maxRows?: number
}

export function PreviewTable({ headers, rows, maxRows = 5 }: PreviewTableProps) {
  const displayRows = rows.slice(0, maxRows)

  return (
    <div className="border border-border rounded-lg overflow-auto max-h-[400px]">
      <Table>
        <TableHeader>
          <TableRow>
            {headers.map((header, index) => (
              <TableHead key={index} className="min-w-[150px]">
                {header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {displayRows.map((row, rowIndex) => (
            <TableRow key={rowIndex}>
              {row.map((cell, cellIndex) => (
                <TableCell key={cellIndex} className="text-sm">
                  {cell !== null && cell !== undefined ? String(cell) : '-'}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {rows.length > maxRows && (
        <div className="p-3 text-center text-sm text-muted-foreground border-t border-border">
          و {rows.length - maxRows} ردیف دیگر...
        </div>
      )}
    </div>
  )
}
