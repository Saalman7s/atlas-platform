'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Pencil, Plus, ChevronDown, ChevronLeft } from 'lucide-react'

interface OrganizationalUnit {
  id: string
  code: string
  title: string
  level: number
  parentId: string | null
  type?: string | null
  description?: string | null
  parent?: { id: string; title: string } | null
  _count: { children: number }
}

export function OrganizationalUnitsForm() {
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingUnit, setEditingUnit] = useState<OrganizationalUnit | null>(null)
  const [expandedUnits, setExpandedUnits] = useState<Set<string>>(new Set())
  const queryClient = useQueryClient()

  const [formData, setFormData] = useState({
    code: '',
    title: '',
    parentId: '',
    type: '',
    description: '',
  })

  // Fetch all units (root level)
  const { data: rootUnits, isLoading } = useQuery<{ units: OrganizationalUnit[] }>({
    queryKey: ['organizational-units', null],
    queryFn: async () => {
      const res = await fetch('/api/organizational-units?parentId=')
      if (!res.ok) throw new Error('Failed to fetch')
      return res.json()
    },
  })

  // Fetch children for a specific parent
  const fetchChildren = async (parentId: string) => {
    const res = await fetch(`/api/organizational-units?parentId=${parentId}`)
    if (!res.ok) throw new Error('Failed to fetch children')
    return res.json()
  }

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch('/api/organizational-units', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || 'خطا در ایجاد واحد')
      }
      return res.json()
    },
    onSuccess: () => {
      toast.success('واحد سازمانی با موفقیت ایجاد شد')
      queryClient.invalidateQueries({ queryKey: ['organizational-units'] })
      setIsDialogOpen(false)
      resetForm()
    },
    onError: (error: Error) => {
      toast.error(error.message)
    },
  })

  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch('/api/organizational-units', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || 'خطا در ویرایش واحد')
      }
      return res.json()
    },
    onSuccess: () => {
      toast.success('واحد سازمانی با موفقیت ویرایش شد')
      queryClient.invalidateQueries({ queryKey: ['organizational-units'] })
      setIsDialogOpen(false)
      resetForm()
    },
    onError: (error: Error) => {
      toast.error(error.message)
    },
  })

  const resetForm = () => {
    setFormData({
      code: '',
      title: '',
      parentId: '',
      type: '',
      description: '',
    })
    setEditingUnit(null)
  }

  const handleOpenCreate = () => {
    resetForm()
    setIsDialogOpen(true)
  }

  const handleOpenEdit = (unit: OrganizationalUnit) => {
    setEditingUnit(unit)
    setFormData({
      code: unit.code,
      title: unit.title,
      parentId: unit.parentId || '',
      type: unit.type || '',
      description: unit.description || '',
    })
    setIsDialogOpen(true)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    const payload = {
      code: formData.code,
      title: formData.title,
      parentId: formData.parentId || null,
      type: formData.type || null,
      description: formData.description || null,
    }

    if (editingUnit) {
      updateMutation.mutate({ id: editingUnit.id, ...payload })
    } else {
      createMutation.mutate(payload)
    }
  }

  const toggleExpand = (unitId: string) => {
    setExpandedUnits((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(unitId)) {
        newSet.delete(unitId)
      } else {
        newSet.add(unitId)
      }
      return newSet
    })
  }

  const renderUnit = (unit: OrganizationalUnit, depth = 0) => {
    const hasChildren = unit._count.children > 0
    const isExpanded = expandedUnits.has(unit.id)

    return (
      <div key={unit.id} className="border-b last:border-0">
        <div
          className="flex items-center gap-3 py-3 px-4 hover:bg-muted/50"
          style={{ paddingRight: `${depth * 2 + 1}rem` }}
        >
          {hasChildren ? (
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0"
              onClick={() => toggleExpand(unit.id)}
            >
              {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </Button>
          ) : (
            <div className="w-6" />
          )}
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="font-mono text-xs">
                {unit.code}
              </Badge>
              <span className="font-medium">{unit.title}</span>
              {unit.type && (
                <Badge variant="secondary" className="text-xs">
                  {unit.type}
                </Badge>
              )}
            </div>
            {unit.description && (
              <p className="text-sm text-muted-foreground mt-1">{unit.description}</p>
            )}
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleOpenEdit(unit)}
          >
            <Pencil className="h-4 w-4 me-2" />
            ویرایش
          </Button>
        </div>

        {isExpanded && hasChildren && (
          <ChildrenList parentId={unit.id} depth={depth + 1} />
        )}
      </div>
    )
  }

  const ChildrenList = ({ parentId, depth }: { parentId: string; depth: number }) => {
    const { data } = useQuery<{ units: OrganizationalUnit[] }>({
      queryKey: ['organizational-units', parentId],
      queryFn: () => fetchChildren(parentId),
      enabled: expandedUnits.has(parentId),
    })

    if (!data?.units) return null

    return (
      <div>
        {data.units.map((unit) => renderUnit(unit, depth))}
      </div>
    )
  }

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-muted-foreground">
          در حال بارگذاری...
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>واحدهای سازمانی</CardTitle>
              <CardDescription>
                مدیریت ساختار سازمانی و واحدهای تابعه
              </CardDescription>
            </div>
            <Button onClick={handleOpenCreate}>
              <Plus className="h-4 w-4 me-2" />
              افزودن واحد
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {rootUnits?.units && rootUnits.units.length > 0 ? (
            <div>
              {rootUnits.units.map((unit) => renderUnit(unit))}
            </div>
          ) : (
            <div className="py-10 text-center text-muted-foreground">
              هیچ واحد سازمانی یافت نشد
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingUnit ? 'ویرایش واحد سازمانی' : 'افزودن واحد سازمانی'}
            </DialogTitle>
            <DialogDescription>
              {editingUnit
                ? 'اطلاعات واحد سازمانی را ویرایش کنید'
                : 'اطلاعات واحد سازمانی جدید را وارد کنید'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="code">کد واحد *</Label>
                <Input
                  id="code"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  placeholder="مثال: 1.4.2"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="type">نوع</Label>
                <Input
                  id="type"
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                  placeholder="مثال: اداره"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="title">عنوان واحد *</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="مثال: اداره مالی"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">توضیحات</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="توضیحات اختیاری درباره واحد"
                rows={3}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDialogOpen(false)}
              >
                انصراف
              </Button>
              <Button
                type="submit"
                disabled={createMutation.isPending || updateMutation.isPending}
              >
                {editingUnit ? 'ذخیره تغییرات' : 'ایجاد واحد'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
