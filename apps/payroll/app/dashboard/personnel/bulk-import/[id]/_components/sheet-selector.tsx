import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { Label } from '@atlas/ui'

interface SheetSelectorProps {
  availableSheets: string[]
  selectedSheet: string
  onSheetChange: (sheet: string) => void
}

export function SheetSelector({ availableSheets, selectedSheet, onSheetChange }: SheetSelectorProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>مرحله ۱: انتخاب شیت</CardTitle>
      </CardHeader>
      <CardContent>
        {availableSheets.length > 0 ? (
          <div className="space-y-2">
            <Label>شیت Excel را انتخاب کنید</Label>
            <Select value={selectedSheet} onValueChange={onSheetChange}>
              <SelectTrigger>
                <SelectValue placeholder="شیت را انتخاب کنید" />
              </SelectTrigger>
              <SelectContent>
                {availableSheets.map((sheet) => (
                  <SelectItem key={sheet} value={sheet}>
                    {sheet}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : (
          <p className="text-muted-foreground">هیچ شیتی یافت نشد</p>
        )}
      </CardContent>
    </Card>
  )
}
