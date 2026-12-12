'use client'

import { useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { ClipboardList } from 'lucide-react'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Textarea } from '@atlas/ui'
import { Badge } from '@atlas/ui'
import { Card, CardContent, CardHeader, CardHeading, CardTitle } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetBody, SheetFooter } from '@atlas/ui'
import { issueCategoryLabels, issueSeverityLabels, issueSeverityVariants, issueStatusLabels, issueStatusVariants } from '@/bonyad/lib/hosting/constants/issue'
import { useCreateIssue, useEventIssues, useUpdateIssue } from '@/bonyad/hooks/use-issues'
import type { CreateIssueValues, UpdateIssueValues } from '@/bonyad/lib/hosting/validations/issue'
import { statColorClasses } from '@/bonyad/components/common/stat-box'

interface IssueRow {
  id: string
  category: string
  severity: string
  status: string
  title: string
  description: string | null
}

function IssueStatusSelect({ eventId, issue }: { eventId: string; issue: IssueRow }) {
  const updateMutation = useUpdateIssue(eventId, issue.id)
  return (
    <Select value={issue.status} onValueChange={(status) => updateMutation.mutate({ status: status as UpdateIssueValues['status'] })}>
      <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
      <SelectContent>
        {Object.entries(issueStatusLabels).map(([value, label]) => (
          <SelectItem key={value} value={value}>{label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function IssuesPanel({ eventId }: { eventId: string }) {
  const { data, isLoading } = useEventIssues(eventId)
  const createMutation = useCreateIssue(eventId)
  const [open, setOpen] = useState(false)

  const { register, control, handleSubmit, reset } = useForm<CreateIssueValues>({
    defaultValues: { category: 'FACILITY', severity: 'MEDIUM', title: '', description: '' },
  })

  async function onSubmit(values: CreateIssueValues) {
    await createMutation.mutateAsync(values)
    reset()
    setOpen(false)
  }

  const items: IssueRow[] = data?.data ?? []

  if (isLoading) return <Skeleton className="h-48 w-full" />

  return (
    <Card>
      <CardHeader>
        <CardHeading>
          <div className="flex items-center gap-2.5">
            <div className={`flex items-center justify-center size-8 rounded-lg shrink-0 ${statColorClasses.destructive}`}>
              <ClipboardList className="size-4" />
            </div>
            <CardTitle>کسری‌ها و پیشنهادها</CardTitle>
          </div>
        </CardHeading>
        <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
          <KeenIcon icon="plus" className="me-1 text-xs" />
          افزودن
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground py-4">موردی ثبت نشده است.</p>
        ) : (
          items.map((issue) => (
            <div key={issue.id} className="flex items-start justify-between gap-3 rounded-md border border-border p-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium">{issue.title}</span>
                  <Badge variant="outline">{issueCategoryLabels[issue.category]}</Badge>
                  <Badge variant={issueSeverityVariants[issue.severity]}>{issueSeverityLabels[issue.severity]}</Badge>
                  <Badge variant={issueStatusVariants[issue.status]}>{issueStatusLabels[issue.status]}</Badge>
                </div>
                {issue.description && <p className="text-xs text-muted-foreground">{issue.description}</p>}
              </div>
              <IssueStatusSelect eventId={eventId} issue={issue} />
            </div>
          ))
        )}
      </CardContent>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left">
          <SheetHeader>
            <SheetTitle>افزودن کسری/مشکل</SheetTitle>
          </SheetHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="contents">
            <SheetBody className="space-y-4">
              <div className="space-y-1.5">
                <Label>عنوان</Label>
                <Input {...register('title', { required: true })} />
              </div>
              <div className="space-y-1.5">
                <Label>دسته</Label>
                <Controller
                  control={control}
                  name="category"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {Object.entries(issueCategoryLabels).map(([value, label]) => (
                          <SelectItem key={value} value={value}>{label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
              <div className="space-y-1.5">
                <Label>شدت</Label>
                <Controller
                  control={control}
                  name="severity"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {Object.entries(issueSeverityLabels).map(([value, label]) => (
                          <SelectItem key={value} value={value}>{label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
              <div className="space-y-1.5">
                <Label>شرح</Label>
                <Textarea rows={4} {...register('description')} />
              </div>
            </SheetBody>
            <SheetFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>لغو</Button>
              <Button type="submit" variant="primary" disabled={createMutation.isPending}>
                {createMutation.isPending ? 'در حال ثبت...' : 'ثبت'}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </Card>
  )
}
