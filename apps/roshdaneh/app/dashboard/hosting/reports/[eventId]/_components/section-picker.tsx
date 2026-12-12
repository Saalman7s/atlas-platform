'use client'

import { Popover, PopoverContent, PopoverTrigger } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Checkbox } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { REPORT_SECTION_IDS, reportSectionLabels, type ReportSectionId } from '@/bonyad/lib/hosting/constants/report'

export function SectionPicker({
  selected,
  onChange,
  onSave,
  saving,
}: {
  selected: ReportSectionId[]
  onChange: (sections: ReportSectionId[]) => void
  onSave: () => void
  saving: boolean
}) {
  function toggle(id: ReportSectionId) {
    onChange(selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id])
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm">
          <KeenIcon icon="setting-4" className="me-1 text-xs" />
          انتخاب بخش‌ها
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-3" align="end">
        <div className="space-y-2 max-h-80 overflow-y-auto">
          {REPORT_SECTION_IDS.map((id) => (
            <div key={id} className="flex items-center gap-2">
              <Checkbox id={`section-${id}`} checked={selected.includes(id)} onCheckedChange={() => toggle(id)} />
              <Label htmlFor={`section-${id}`} className="text-sm font-normal cursor-pointer">
                {reportSectionLabels[id]}
              </Label>
            </div>
          ))}
        </div>
        <Button variant="primary" size="sm" className="w-full mt-3" disabled={saving} onClick={onSave}>
          {saving ? 'در حال ذخیره...' : 'ذخیره'}
        </Button>
      </PopoverContent>
    </Popover>
  )
}
