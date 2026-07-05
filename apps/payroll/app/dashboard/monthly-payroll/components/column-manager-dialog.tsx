// Source: Custom implementation for dynamic column configuration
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
import { ColumnFormDialog } from './column-form-dialog'

interface ColumnConfig {
  id: string
  fieldName: string
  fieldLabel: string
  category: string
  dataType: string
  isActive: boolean
  isCustom: boolean
  sortOrder: number
}

interface ColumnManagerDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  contractId: string
  onColumnsChanged: () => void
}

const CATEGORY_LABELS: Record<string, string> = {
  benefits: 'حقوق و مزایا',
  salaryDeductions: 'کسورات حقوق',
  additionalBenefits: 'مزایای اضافی',
  benefitDeductions: 'کسورات مزایا',
  payment: 'پرداختی',
}

export function ColumnManagerDialog({
  open,
  onOpenChange,
  contractId,
  onColumnsChanged,
}: ColumnManagerDialogProps) {
  const [columns, setColumns] = useState<ColumnConfig[]>([])
  const [loading, setLoading] = useState(false)
  const [formDialogOpen, setFormDialogOpen] = useState(false)
  const [editingColumn, setEditingColumn] = useState<ColumnConfig | undefined>()

  const fetchColumns = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/payroll-columns?contractId=${contractId}`)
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
  }, [open, contractId])

  const handleToggleActive = async (columnId: string, currentActive: boolean) => {
    try {
      const response = await fetch(`/api/payroll-columns/${columnId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !currentActive }),
      })

      if (!response.ok) throw new Error('خطا در تغییر وضعیت ستون')

      toast.success(currentActive ? 'ستون غیرفعال شد' : 'ستون فعال شد')
      fetchColumns()
      onColumnsChanged()
    } catch (error) {
      toast.error('خطا در تغییر وضعیت ستون')
    }
  }

  const handleDelete = async (columnId: string, isCustom: boolean) => {
    if (!isCustom) {
      toast.error('ستون‌های سیستمی قابل حذف نیستند')
      return
    }

    if (!confirm('آیا از حذف این ستون اطمینان دارید؟')) return

    try {
      const response = await fetch(`/api/payroll-columns/${columnId}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const error = await response.json()
        toast.error(error.error || 'خطا در حذف ستون')
        return
      }

      toast.success('ستون با موفقیت حذف شد')
      fetchColumns()
      onColumnsChanged()
    } catch (error) {
      toast.error('خطا در حذف ستون')
    }
  }

  const handleEdit = (column: ColumnConfig) => {
    setEditingColumn(column)
    setFormDialogOpen(true)
  }

  const handleMoveUp = async (index: number) => {
    if (index === 0) return
    const newColumns = [...columns]
    ;[newColumns[index - 1], newColumns[index]] = [newColumns[index], newColumns[index - 1]]
    await updateSortOrders(newColumns)
  }

  const handleMoveDown = async (index: number) => {
    if (index === columns.length - 1) return
    const newColumns = [...columns]
    ;[newColumns[index], newColumns[index + 1]] = [newColumns[index + 1], newColumns[index]]
    await updateSortOrders(newColumns)
  }

  const updateSortOrders = async (newColumns: ColumnConfig[]) => {
    try {
      // Update sortOrder for all columns
      const updates = newColumns.map((col, idx) => ({
        id: col.id,
        sortOrder: idx,
      }))

      for (const update of updates) {
        await fetch(`/api/payroll-columns/${update.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sortOrder: update.sortOrder }),
        })
      }

      setColumns(newColumns)
      onColumnsChanged()
      toast.success('ترتیب ستون‌ها به‌روزرسانی شد')
    } catch (error) {
      toast.error('خطا در تغییر ترتیب ستون‌ها')
    }
  }

  const handleFormSuccess = () => {
    fetchColumns()
    onColumnsChanged()
    setEditingColumn(undefined)
  }

  const groupedColumns = columns.reduce((acc, col) => {
    if (!acc[col.category]) acc[col.category] = []
    acc[col.category].push(col)
    return acc
  }, {} as Record<string, ColumnConfig[]>)

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[700px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>مدیریت ستون‌های فیش حقوقی</DialogTitle>
            <DialogDescription>
              ستون‌های نمایشی را فعال/غیرفعال کنید، ترتیب آن‌ها را تغییر دهید یا ستون سفارشی اضافه کنید
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            <div className="flex justify-end">
              <Button
                onClick={() => {
                  setEditingColumn(undefined)
                  setFormDialogOpen(true)
                }}
              >
                <KeenIcon icon="plus" className="me-2" />
                افزودن ستون جدید
              </Button>
            </div>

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
                      {cols.map((col, index) => {
                        const globalIndex = columns.findIndex((c) => c.id === col.id)
                        
                        // Check if this is the first column in its category
                        const isFirstInCategory = globalIndex === 0 || 
                          columns[globalIndex - 1]?.category !== col.category
                        
                        // Check if this is the last column in its category
                        const isLastInCategory = globalIndex === columns.length - 1 || 
                          columns[globalIndex + 1]?.category !== col.category
                        
                        return (
                          <div
                            key={col.id}
                            className="flex items-center gap-3 p-3 border border-border rounded-lg bg-card"
                          >
                            <div className="flex items-center gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleMoveUp(globalIndex)}
                                disabled={isFirstInCategory}
                                className="h-8 w-8 p-0"
                              >
                                <KeenIcon icon="arrow-up" className="text-base" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleMoveDown(globalIndex)}
                                disabled={isLastInCategory}
                                className="h-8 w-8 p-0"
                              >
                                <KeenIcon icon="arrow-down" className="text-base" />
                              </Button>
                            </div>

                            <div className="flex items-center gap-2">
                              <Checkbox
                                id={`active-${col.id}`}
                                checked={col.isActive}
                                onCheckedChange={() => handleToggleActive(col.id, col.isActive)}
                              />
                              <Label
                                htmlFor={`active-${col.id}`}
                                className="cursor-pointer font-normal"
                              >
                                {col.isActive ? 'فعال' : 'غیرفعال'}
                              </Label>
                            </div>

                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <span className="font-medium">{col.fieldLabel}</span>
                                <code className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">
                                  {col.fieldName}
                                </code>
                                {col.isCustom && (
                                  <Badge variant="secondary" className="text-xs">
                                    سفارشی
                                  </Badge>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEdit(col)}
                                className="h-8 w-8 p-0"
                              >
                                <KeenIcon icon="pencil" className="text-base" />
                              </Button>
                              {col.isCustom && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDelete(col.id, col.isCustom)}
                                  className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                                >
                                  <KeenIcon icon="trash" className="text-base" />
                                </Button>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <ColumnFormDialog
        open={formDialogOpen}
        onOpenChange={setFormDialogOpen}
        contractId={contractId}
        column={editingColumn}
        onSuccess={handleFormSuccess}
      />
    </>
  )
}
