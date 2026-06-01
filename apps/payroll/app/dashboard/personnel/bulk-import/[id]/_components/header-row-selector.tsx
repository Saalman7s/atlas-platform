import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { Label } from '@atlas/ui'
import type { PreviewRow } from './types'

interface HeaderRowSelectorProps {
  previewRows: PreviewRow[]
  headerRowIndex: number | null
  onHeaderRowChange: (index: number) => void
}

export function HeaderRowSelector({ previewRows, headerRowIndex, onHeaderRowChange }: HeaderRowSelectorProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>مرحله ۲: انتخاب ردیف عناوین ستون‌ها</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <Label>ردیف عناوین ستون‌ها را انتخاب کنید</Label>
          <Select
            value={headerRowIndex !== null ? String(headerRowIndex) : ''}
            onValueChange={(value) => onHeaderRowChange(Number(value))}
          >
            <SelectTrigger>
              <SelectValue placeholder="ردیف عناوین را انتخاب کنید" />
            </SelectTrigger>
            <SelectContent>
              {previewRows.map((row, index) => (
                <SelectItem key={index} value={String(index)}>
                  <div className="flex gap-2 text-xs font-mono">
                    <span className="font-bold">ردیف {row.rowNumber}:</span>
                    <span className="text-muted-foreground">
                      {row.cells.slice(0, 5).join(' | ')}
                      {row.cells.length > 5 && ' | ...'}
                    </span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardContent>
    </Card>
  )
}
