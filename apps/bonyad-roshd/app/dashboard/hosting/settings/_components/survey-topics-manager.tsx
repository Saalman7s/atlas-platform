// Source: apps/mizban/app/dashboard/settings/_components/settings-form.tsx (الگوی فرم + Dialog)
'use client'

import { useEffect, useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Card, CardContent, CardFooter, CardHeader, CardHeading, CardTitle } from '@atlas/ui'
import { Textarea } from '@atlas/ui'
import { Switch, SwitchWrapper } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { Badge } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter,
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction,
} from '@atlas/ui'
import { useSystemSettings } from '@/hooks/use-system-settings'
import { useUpdateSurveySettings } from '@/hooks/use-sms-settings'
import { useSurveyTopics, useCreateSurveyTopic, useUpdateSurveyTopic, useDeleteSurveyTopic } from '@/hooks/use-survey-topics'
import type { SurveyTopicNode } from '@/lib/hosting/services/survey-service'

type TopicFormValues = { title: string; order: number; active: boolean }

function TopicEditDialog({
  open,
  onOpenChange,
  topicId,
  parentId,
  defaultValues,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  topicId?: string
  parentId?: string | null
  defaultValues: TopicFormValues
}) {
  const { register, control, handleSubmit, reset } = useForm<TopicFormValues>({ defaultValues })
  const createMutation = useCreateSurveyTopic()
  const updateMutation = useUpdateSurveyTopic(topicId ?? '')

  useEffect(() => { if (open) reset(defaultValues) }, [open, defaultValues, reset])

  async function onSubmit(values: TopicFormValues) {
    if (topicId) {
      await updateMutation.mutateAsync(values)
    } else {
      await createMutation.mutateAsync({ title: values.title, order: values.order, parentId: parentId ?? null })
    }
    onOpenChange(false)
  }

  const pending = createMutation.isPending || updateMutation.isPending

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{topicId ? 'ویرایش موضوع' : 'افزودن موضوع'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogBody className="space-y-4">
            <div className="space-y-1.5">
              <Label>عنوان</Label>
              <Input {...register('title', { required: true })} />
            </div>
            <div className="space-y-1.5">
              <Label>ترتیب</Label>
              <Input type="number" {...register('order', { valueAsNumber: true })} />
            </div>
            {topicId && (
              <div className="flex items-center justify-between">
                <Label>فعال</Label>
                <Controller
                  control={control}
                  name="active"
                  render={({ field }) => (
                    <SwitchWrapper>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </SwitchWrapper>
                  )}
                />
              </div>
            )}
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>لغو</Button>
            <Button type="submit" variant="primary" disabled={pending}>{pending ? 'در حال ذخیره...' : 'ذخیره'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function TopicRow({ node, depth, onAddChild, onEdit, onDelete }: {
  node: SurveyTopicNode
  depth: number
  onAddChild: (parentId: string) => void
  onEdit: (node: SurveyTopicNode) => void
  onDelete: (node: SurveyTopicNode) => void
}) {
  return (
    <div>
      <div className="flex items-center justify-between py-2 border-b border-border" style={{ paddingInlineStart: depth * 20 }}>
        <div className="flex items-center gap-2">
          <span className="text-sm">{node.title}</span>
          {!node.active && <Badge variant="outline">غیرفعال</Badge>}
        </div>
        <div className="flex items-center gap-1">
          <Button type="button" variant="ghost" size="sm" onClick={() => onAddChild(node.id)}>
            <KeenIcon icon="plus" className="text-xs" />
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => onEdit(node)}>
            <KeenIcon icon="pencil" className="text-xs" />
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => onDelete(node)}>
            <KeenIcon icon="trash" className="text-xs" />
          </Button>
        </div>
      </div>
      {node.children.map((child) => (
        <TopicRow key={child.id} node={child} depth={depth + 1} onAddChild={onAddChild} onEdit={onEdit} onDelete={onDelete} />
      ))}
    </div>
  )
}

function ShareTemplateCard({ initialValue }: { initialValue: string }) {
  const [value, setValue] = useState(initialValue)
  const updateMutation = useUpdateSurveySettings()

  useEffect(() => setValue(initialValue), [initialValue])

  return (
    <Card>
      <CardHeader>
        <CardHeading>
          <CardTitle>قالب پیام اشتراک‌گذاری نظرسنجی</CardTitle>
        </CardHeading>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-xs text-muted-foreground">
          این متن در صفحه‌ی گزارش دوره، برای کپی و ارسال لینک نظرسنجی در شبکه‌های اجتماعی پیشنهاد داده می‌شود (مستقل از پیامک). متغیرهای قابل استفاده:{' '}
          <span dir="ltr" className="font-mono">{'{tenantName} {eventName} {startDate} {endDate} {surveyUrl}'}</span>
        </p>
        <Textarea rows={4} dir="rtl" value={value} onChange={(e) => setValue(e.target.value)} />
      </CardContent>
      <CardFooter className="justify-end">
        <Button
          type="button"
          variant="primary"
          disabled={updateMutation.isPending || !value.trim()}
          onClick={() => updateMutation.mutate({ surveyShareTemplate: value })}
        >
          {updateMutation.isPending ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
        </Button>
      </CardFooter>
    </Card>
  )
}

export function SurveyTopicsManager() {
  const { data: settingsData, isLoading: settingsLoading } = useSystemSettings()
  const updateSurveySettings = useUpdateSurveySettings()
  const { data: topicsData, isLoading: topicsLoading } = useSurveyTopics()
  const deleteMutation = useDeleteSurveyTopic()

  const [dialogState, setDialogState] = useState<{ open: boolean; topic?: SurveyTopicNode; parentId?: string | null }>({ open: false })
  const [deleteTarget, setDeleteTarget] = useState<SurveyTopicNode | null>(null)

  const tree: SurveyTopicNode[] = topicsData?.data ?? []
  const enableSurvey: boolean = settingsData?.data?.enableSurvey ?? true
  const surveyShareTemplate: string = settingsData?.data?.surveyShareTemplate ?? ''

  if (settingsLoading || topicsLoading) return <Skeleton className="h-96 w-full" />

  return (
    <div className="space-y-5">
      <Card>
        <CardContent className="flex items-center justify-between py-5">
          <div>
            <Label>فعال‌سازی نظرسنجی</Label>
            <p className="text-xs text-muted-foreground">فرم عمومی نظرسنجی و منوی نتایج نمایش داده شود</p>
          </div>
          <SwitchWrapper>
            <Switch
              checked={enableSurvey}
              onCheckedChange={(checked) => updateSurveySettings.mutate({ enableSurvey: checked })}
            />
          </SwitchWrapper>
        </CardContent>
      </Card>

      <ShareTemplateCard initialValue={surveyShareTemplate} />

      <Card>
        <CardHeader>
          <CardHeading>
            <CardTitle>موضوعات نظرسنجی</CardTitle>
          </CardHeading>
          <Button type="button" variant="outline" size="sm" onClick={() => setDialogState({ open: true, parentId: null })}>
            <KeenIcon icon="plus" className="me-1 text-xs" />
            افزودن موضوع ریشه
          </Button>
        </CardHeader>
        <CardContent>
          {tree.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4">موضوعی ثبت نشده است.</p>
          ) : (
            tree.map((node) => (
              <TopicRow
                key={node.id}
                node={node}
                depth={0}
                onAddChild={(parentId) => setDialogState({ open: true, parentId })}
                onEdit={(topic) => setDialogState({ open: true, topic })}
                onDelete={setDeleteTarget}
              />
            ))
          )}
        </CardContent>
      </Card>

      <TopicEditDialog
        open={dialogState.open}
        onOpenChange={(open) => setDialogState((s) => ({ ...s, open }))}
        topicId={dialogState.topic?.id}
        parentId={dialogState.parentId}
        defaultValues={{
          title: dialogState.topic?.title ?? '',
          order: dialogState.topic?.order ?? 0,
          active: dialogState.topic?.active ?? true,
        }}
      />

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف موضوع</AlertDialogTitle>
            <AlertDialogDescription>
              اگر این موضوع پاسخ ثبت‌شده داشته باشد، به‌جای حذف غیرفعال می‌شود. آیا مطمئنید؟
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>لغو</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (deleteTarget) await deleteMutation.mutateAsync(deleteTarget.id)
                setDeleteTarget(null)
              }}
            >
              حذف/غیرفعال‌سازی
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
