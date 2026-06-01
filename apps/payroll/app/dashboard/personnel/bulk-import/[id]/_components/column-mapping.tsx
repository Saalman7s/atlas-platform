import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { FIELD_DEFINITIONS } from './types'

interface ColumnMappingProps {
  headers: string[]
  dataRowsCount: number
  columnMapping: Record<string, string>
  onMappingChange: (mapping: Record<string, string>) => void
}

export function ColumnMapping({ headers, dataRowsCount, columnMapping, onMappingChange }: ColumnMappingProps) {
  const handleFieldChange = (fieldKey: string, value: string) => {
    onMappingChange({
      ...columnMapping,
      [fieldKey]: value === '__NONE__' ? '' : value,
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>مرحله ۳: تطبیق ستون‌ها</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            تعداد ستون‌های یافت شده: {headers.length} | تعداد ردیف‌های داده: {dataRowsCount}
          </p>

          <div className="grid gap-4 md:grid-cols-2">
            {FIELD_DEFINITIONS.map((field) => (
              <div key={field.key} className="flex flex-col gap-2">
                <Label>
                  {field.label}
                  {field.required && <span className="text-destructive me-1">*</span>}
                </Label>
                <Select
                  value={columnMapping[field.key] || '__NONE__'}
                  onValueChange={(value) => handleFieldChange(field.key, value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="ستون را انتخاب کنید" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__NONE__">-- انتخاب نشده --</SelectItem>
                    {headers.map((header, index) => (
                      <SelectItem key={index} value={`${header}__${index}`}>
                        {header}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
