import { Card, CardContent, CardHeader, CardTitle, Button } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { KeenIcon } from '@/components/ui/keen-icon'

interface ImportOptionsProps {
  importMode: 'CREATE' | 'UPDATE' | 'UPSERT'
  overwriteExisting: boolean
  processing: boolean
  onImportModeChange: (mode: 'CREATE' | 'UPDATE' | 'UPSERT') => void
  onOverwriteChange: (overwrite: boolean) => void
  onProcess: () => void
}

export function ImportOptions({
  importMode,
  overwriteExisting,
  processing,
  onImportModeChange,
  onOverwriteChange,
  onProcess,
}: ImportOptionsProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>مرحله ۴: تنظیمات ورود</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <div className="flex flex-col gap-2">
            <Label>حالت ورود</Label>
            <Select value={importMode} onValueChange={(value: any) => onImportModeChange(value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="CREATE">فقط ایجاد (رکوردهای جدید)</SelectItem>
                <SelectItem value="UPDATE">فقط به‌روزرسانی (رکوردهای موجود)</SelectItem>
                <SelectItem value="UPSERT">ایجاد یا به‌روزرسانی</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="overwrite"
              checked={overwriteExisting}
              onChange={(e) => onOverwriteChange(e.target.checked)}
              className="rounded border-gray-300"
            />
            <Label htmlFor="overwrite" className="cursor-pointer">
              بازنویسی اطلاعات موجود
            </Label>
          </div>

          <Button onClick={onProcess} disabled={processing} className="w-full mt-4">
            {processing ? (
              <>
                <KeenIcon icon="loading" className="animate-spin me-2" />
                در حال پردازش...
              </>
            ) : (
              <>
                <KeenIcon icon="check" className="me-2" />
                شروع پردازش
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
