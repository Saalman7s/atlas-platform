// Source: Custom implementation for monthly payroll column visibility
'use client'

import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Button,
  Badge,
  Checkbox,
  Label,
} from '@atlas/ui'
import { toast } from 'sonner'
import { KeenIcon } from '@/components/ui/keen-icon'

interface ColumnConfig {
  id: string
  fieldName: string
  fieldLabel: string
  category: string
  dataType: string
  isActive: boolean
  isCustom: boolean
  isVisible: boolean
  sortOrder: number
}

interface MonthlyColumnVisibilityDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  monthlyPayrollId: string
  onColumnsChanged: () => void
}

const CATEGORY_LABELS: Record<string, string> = {
  benefits: 'حقوق و مزایا',
  salaryDeductions: 'کسورات حقوق',
  additionalBenefits: 'مزایای اضافی',
  benefitDeductions: 'کسورات مزایا',
  payment: 'پرداختی',
}

export function MonthlyColumnVisibilityDialog({
  open,
  onOpenChange,
  monthlyPayrollId,
  onColumnsChanged,
}: MonthlyColumnVisibilityDialogProps) {
  const [columns, setColumns] = useState<ColumnConfig[]>([])
  const [loading, setLoading] = useState(false)

  const fetchColumns = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/monthly-payroll/${monthlyPayrollId}/columns`)
      if (!response.ok) throw new Error('خطا در دریافت ستون‌ها')
      const data = await response.json()
      setColumns(data.columns || [])
    } catch (error) {
      toast.error('خطا در دریافت ستون‌ها')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- refetch-on-dialog-open
      fetchColumns()
    }
  }, [open, monthlyPayrollId])

  const handleToggleVisibility = async (columnId: string, currentVisible: boolean) => {
    try {
      const response = await fetch(`/api/monthly-payroll/${monthlyPayrollId}/columns`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          columnConfigId: columnId,
          isVisible: !currentVisible,
        }),
      })

      if (!response.ok) throw new Error('خطا در تغییر وضعیت نمایش ستون')

      toast.success(currentVisible ? 'ستون مخفی شد' : 'ستون نمایش داده می‌شود')
      fetchColumns()
      onColumnsChanged()
    } catch (error) {
      toast.error('خطا در تغییر وضعیت نمایش ستون')
    }
  }

  const groupedColumns = columns.reduce((acc, col) => {
    if (!acc[col.category]) acc[col.category] = []
    acc[col.category].push(col)
    return acc
  }, {} as Record<string, ColumnConfig[]>)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>مدیریت ستون‌های این لیست حقوق</DialogTitle>
          <DialogDescription>
            ستون‌هایی که در این لیست حقوق نمایش داده می‌شوند را انتخاب کنید
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">در حال بارگذاری...</div>
          ) : (
            <div className="space-y-6">
              {Object.entries(groupedColumns).map(([category, cols]) => (
                <div key={category} className="space-y-3">
                  <h3 className="text-sm font-semibold text-foreground">
                    {CATEGORY_LABELS[category] || category}
                  </h3>
                  <div className="space-y-2">
                    {cols.map((col) => (
                      <div
                        key={col.id}
                        className="flex items-center justify-between p-3 rounded-lg border border-border bg-card hover:bg-accent/50 transition-colors"
                      >
                        <div className="flex items-center gap-3 flex-1">
                          <Checkbox
                            id={`visible-${col.id}`}
                            checked={col.isVisible}
                            onCheckedChange={() => handleToggleVisibility(col.id, col.isVisible)}
                          />
                          <Label
                            htmlFor={`visible-${col.id}`}
                            className="flex-1 cursor-pointer"
                          >
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium">{col.fieldLabel}</span>
                              <code className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">
                                {col.fieldName}
                              </code>
                              {col.isCustom && (
                                <Badge variant="primary" className="text-xs">
                                  سفارشی
                                </Badge>
                              )}
                              {!col.isActive && (
                                <Badge variant="secondary" className="text-xs">
                                  غیرفعال در پیمان
                                </Badge>
                              )}
                            </div>
                          </Label>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            بستن
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
