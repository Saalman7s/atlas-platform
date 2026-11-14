// Source: apps/bazaar/app/(protected)/exhibitions/components/exhibition-form-sheet.tsx (همان الگو: useState + Sheet)
'use client'

import { useMemo, useState } from 'react'
import { JalaliDatePicker } from '@atlas/persian-date'
import {
  Button,
  Checkbox,
  Input,
  Label,
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  Switch,
} from '@atlas/ui'
import { useMoney } from '@/hooks/use-money'
import { useCategoryList } from '../../categories/hooks/use-categories'
import { buildCategoryTree } from '../../categories/lib/tree'
import type { CategoryRow } from '../../categories/types'
import { computeCampaignPrice } from '@/lib/pricing/campaign-price'
import { useCreatePriceCampaign, useUpdatePriceCampaign } from '../hooks/use-price-campaigns'
import type { PriceCampaignRow } from '../types'

/** ISO datetime سرور → `YYYY-MM-DD` که JalaliDatePicker می‌خواهد */
function toDateInput(value: string | null | undefined): string {
  return value ? value.slice(0, 10) : ''
}

/** قیمت نمونه برای پیش‌نمایش زندهٔ قاعده — همان مقیاسی که در جدول جشنوارهٔ آوین رایج بود */
const PREVIEW_BASE_PRICE = 810_000

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** null یعنی «کمپین جدید» */
  campaign: PriceCampaignRow | null
}

export function CampaignFormSheet({ open, onOpenChange, campaign }: Props) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{campaign ? 'ویرایش کمپین' : 'کمپین قیمت جشنواره — جدید'}</SheetTitle>
        </SheetHeader>
        {open && (
          <CampaignForm key={campaign?.id ?? 'new'} campaign={campaign} onDone={() => onOpenChange(false)} />
        )}
      </SheetContent>
    </Sheet>
  )
}

function CampaignForm({ campaign, onDone }: { campaign: PriceCampaignRow | null; onDone: () => void }) {
  const [title, setTitle] = useState(campaign?.title ?? '')
  const [percent, setPercent] = useState(campaign?.percent ?? 20)
  const [roundStep, setRoundStep] = useState(campaign?.roundStep ?? 5000)
  const [charmDelta, setCharmDelta] = useState(campaign?.charmDelta ?? 1000)
  const [startsAt, setStartsAt] = useState(toDateInput(campaign?.startsAt))
  const [endsAt, setEndsAt] = useState(toDateInput(campaign?.endsAt))
  const [isActive, setIsActive] = useState(campaign?.isActive ?? true)
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>(campaign?.categoryIds ?? [])

  const { formatMoney: fmt, unitLabel } = useMoney()
  const { data: categoryData } = useCategoryList()
  // درخت دسته‌ها با عمق برای نمایش تورفتگی — اگر depth در پاسخ API نباشد، buildCategoryTree محاسبه می‌کند
  const treeCategories = useMemo(
    () => buildCategoryTree((categoryData?.data?.items ?? []) as (CategoryRow & { depth?: number })[]),
    [categoryData],
  )

  const createMutation = useCreatePriceCampaign()
  // بدون شرط صدا زده می‌شود (قاعدهٔ hooks) — id خالی وقتی campaign نیست، که هرگز استفاده
  // نمی‌شود چون شاخهٔ campaign?campaign بودن پایین تعیین می‌کند کدام mutation صدا زده شود
  const updateMutation = useUpdatePriceCampaign(campaign?.id ?? '')
  const pending = createMutation.isPending || updateMutation.isPending
  const canSubmit = Boolean(title.trim() && startsAt) && !pending

  const previewPrice = useMemo(
    () => computeCampaignPrice(PREVIEW_BASE_PRICE, { percent, roundStep, charmDelta }),
    [percent, roundStep, charmDelta],
  )

  function toggleCategory(id: string, checked: boolean) {
    setSelectedCategoryIds((prev) => (checked ? [...prev, id] : prev.filter((c) => c !== id)))
  }

  async function handleSubmit() {
    if (!canSubmit) return
    const payload = {
      title: title.trim(),
      percent,
      roundStep,
      charmDelta,
      startsAt,
      endsAt: endsAt || null,
      isActive,
      categoryIds: selectedCategoryIds,
    }
    if (campaign) {
      await updateMutation.mutateAsync(payload)
    } else {
      await createMutation.mutateAsync(payload)
    }
    onDone()
  }

  return (
    <>
      <SheetBody className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="campaign-title">
            عنوان کمپین <span className="text-destructive">*</span>
          </Label>
          <Input
            id="campaign-title"
            placeholder="مثلاً «جشنوارهٔ افتتاحیه»"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="campaign-percent">درصد (٪)</Label>
            <Input
              id="campaign-percent"
              type="number"
              min={0}
              max={100}
              dir="ltr"
              value={percent}
              onChange={(e) => setPercent(e.target.value === '' ? 0 : Number(e.target.value))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="campaign-roundStep">پلهٔ گرد کردن</Label>
            <Input
              id="campaign-roundStep"
              type="number"
              min={0}
              dir="ltr"
              value={roundStep}
              onChange={(e) => setRoundStep(e.target.value === '' ? 0 : Number(e.target.value))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="campaign-charmDelta">تعدیل جذاب</Label>
            <Input
              id="campaign-charmDelta"
              type="number"
              min={0}
              dir="ltr"
              value={charmDelta}
              onChange={(e) => setCharmDelta(e.target.value === '' ? 0 : Number(e.target.value))}
            />
          </div>
        </div>

        <p className="text-xs text-muted-foreground rounded-md border border-dashed border-border p-2">
          پیش‌نمایش: قیمت پایهٔ {fmt(PREVIEW_BASE_PRICE)} با این قاعده می‌شود{' '}
          <span className="font-mono font-medium text-foreground">{fmt(previewPrice)}</span>
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>
              تاریخ شروع <span className="text-destructive">*</span>
            </Label>
            <JalaliDatePicker value={startsAt} onChange={setStartsAt} maxDate={endsAt || undefined} />
          </div>
          <div className="space-y-1.5">
            <Label>تاریخ پایان (خالی = بی‌پایان)</Label>
            <JalaliDatePicker value={endsAt} onChange={setEndsAt} minDate={startsAt || undefined} />
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-md border border-border p-3">
          <Label htmlFor="campaign-isActive" className="cursor-pointer">
            کمپین فعال است
          </Label>
          <Switch id="campaign-isActive" checked={isActive} onCheckedChange={setIsActive} />
        </div>

        <div className="space-y-1.5">
          <Label>دامنهٔ دسته‌ها (خالی = همهٔ کالاها)</Label>
          <p className="text-xs text-muted-foreground">
            با انتخاب یک گروه، همهٔ زیرگروه‌هایش هم مشمول می‌شوند (Q16)
          </p>
          <div className="max-h-48 overflow-y-auto rounded-md border border-border p-2 space-y-1.5">
            {treeCategories.length === 0 && (
              <p className="text-xs text-muted-foreground p-1">دسته‌بندی‌ای ثبت نشده</p>
            )}
            {treeCategories.map((c) => (
              <div
                key={c.id}
                className="flex items-center gap-2"
                style={{ paddingInlineStart: `${c.depth * 1.25}rem` }}
              >
                <Checkbox
                  id={`campaign-category-${c.id}`}
                  checked={selectedCategoryIds.includes(c.id)}
                  onCheckedChange={(checked) => toggleCategory(c.id, checked === true)}
                />
                <Label htmlFor={`campaign-category-${c.id}`} className="cursor-pointer font-normal">
                  {c.depth > 0 && <span className="text-muted-foreground me-1">›</span>}
                  {c.name}
                </Label>
              </div>
            ))}
          </div>
        </div>
      </SheetBody>

      <SheetFooter>
        <Button variant="outline" onClick={onDone} disabled={pending}>
          انصراف
        </Button>
        <Button variant="primary" disabled={!canSubmit} onClick={handleSubmit}>
          {pending ? 'در حال ذخیره...' : campaign ? 'ذخیرهٔ تغییرات' : 'ثبت کمپین'}
        </Button>
      </SheetFooter>
    </>
  )
}
