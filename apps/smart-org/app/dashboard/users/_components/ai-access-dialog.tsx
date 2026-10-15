// دسترسی دستیار (ایستگاه/مسیر هوش مصنوعی) — کارت ۱۷.
// Source: apps/mizban/app/dashboard/users/_components/edit-access-dialog.tsx
// (نزدیک‌ترین الگوی «دیالوگ دسترسی» — تیک به‌ازای هر گزینه + فیلد شرطی)، شکل
// کلی دیالوگ و فوتر از apps/smart-org/.../edit-member-dialog.tsx (کارت ۲۳).
// این فایل self-contained است (fetch مستقیم با react-query، بی `_hooks.ts`
// ی صفحه — آن فایل در مالکیت این کارت نیست) چون کارت فقط همین یک فایل تازه
// را به من می‌دهد.
'use client'

import { useEffect, useMemo, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogBody,
  DialogFooter,
} from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Checkbox } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import type { MemberRow } from '../_hooks'

// عمداً رشته‌ی تخت، نه enum ی `@/lib/db` — آن ماژول Prisma client ی سرور را
// هم با خودش می‌آورد و این یک کامپوننت کلاینت است (همان قاعده‌ای که
// `edit-member-dialog.tsx` با نقش‌ها رعایت کرده: 'OWNER' رشته است نه enum).
type AiRouteValue = 'CLAUDE_CODE_OWNER' | 'ANTHROPIC_API' | 'OLLAMA'

const ROUTE_LABELS: Record<AiRouteValue, string> = {
  CLAUDE_CODE_OWNER: 'مسیر ۱ — Claude Code',
  ANTHROPIC_API: 'مسیر ۲ — Anthropic API',
  OLLAMA: 'مسیر ۳ — Ollama (رایگان)',
}

// ایستگاه‌های واقعی این استقرار — هم‌نام `SMART_ORG_CLAUDE_STATIONS` ی
// `.env`. اگر ایستگاه تازه‌ای اضافه شد، فقط همین آرایه (نه schema، نه
// migration) عوض می‌شود.
const REAL_STATIONS = [
  { id: 'saeed', label: 'ایستگاه سعید' },
  { id: 'redman', label: 'ایستگاه redman' },
  { id: 'zeynali', label: 'ایستگاه zeynali' },
]
// شناسه‌ی رزرو استخر — `station-pool/DESIGN.md` §۱ تصمیم ۲: درگاه خودش
// ایستگاه را انتخاب می‌کند؛ نام ایستگاه واقعی هیچ‌وقت در UI کارمند دیده
// نمی‌شود، نه حتی همین‌جا.
const POOL_STATION = { id: 'pool', label: 'استخر ایستگاه‌ها (سوییچ خودکار)' }
const ALL_STATIONS = [...REAL_STATIONS, POOL_STATION]

interface GrantRow {
  id: string
  station: string
  route: AiRouteValue
  maxDailyMessages: number | null
  revokedAt: string | null
  gatewayLive: boolean | null
}

interface RowState {
  checked: boolean
  route: AiRouteValue
  maxDailyMessages: string
  gatewayLive: boolean | null
}

function defaultRowState(): RowState {
  return { checked: false, route: 'OLLAMA', maxDailyMessages: '', gatewayLive: null }
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  member: MemberRow | null
}

export function AiAccessDialog({ open, onOpenChange, member }: Props) {
  const qc = useQueryClient()
  const [rows, setRows] = useState<Record<string, RowState>>({})

  const { data, isLoading } = useQuery({
    queryKey: ['staff-ai-access', member?.id],
    queryFn: async () => {
      const res = await fetch(`/api/staff-access?membershipId=${member?.id}`)
      if (!res.ok) throw new Error('خطا در دریافت دسترسی‌ها')
      return res.json() as Promise<{ success: boolean; data: GrantRow[] }>
    },
    enabled: open && !!member?.id,
  })

  useEffect(() => {
    if (!open) return
    const next: Record<string, RowState> = {}
    for (const s of ALL_STATIONS) next[s.id] = defaultRowState()
    for (const g of data?.data ?? []) {
      next[g.station] = {
        checked: true,
        route: g.route,
        maxDailyMessages: g.maxDailyMessages != null ? String(g.maxDailyMessages) : '',
        gatewayLive: g.gatewayLive,
      }
    }
    setRows(next)
  }, [open, data])

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!member) return
      const results: GrantRow[] = []
      for (const station of ALL_STATIONS.map((s) => s.id)) {
        const before = data?.data?.find((g) => g.station === station)
        const now = rows[station]
        if (!now) continue

        if (now.checked) {
          // ثبت/به‌روزرسانی — همیشه فرستاده می‌شود تا تغییر مسیر/سقف هم
          // بدون نیاز به uncheck/check ذخیره شود.
          const res = await fetch('/api/staff-access', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              membershipId: member.id,
              station,
              route: now.route,
              maxDailyMessages: now.maxDailyMessages ? Number(now.maxDailyMessages) : null,
            }),
          })
          if (!res.ok) {
            const e = await res.json()
            throw new Error(e.error || 'خطا در ثبت دسترسی')
          }
          const json = await res.json()
          results.push(json.data)
        } else if (before) {
          // قبلاً فعال بود، الان تیک برداشته شده ⇒ لغو.
          const res = await fetch(
            `/api/staff-access?membershipId=${member.id}&station=${encodeURIComponent(station)}`,
            { method: 'DELETE' },
          )
          if (!res.ok) {
            const e = await res.json()
            throw new Error(e.error || 'خطا در لغو دسترسی')
          }
        }
      }
      return results
    },
    onSuccess: (results) => {
      qc.invalidateQueries({ queryKey: ['staff-ai-access', member?.id] })
      toast.success('دسترسی دستیار به‌روزرسانی شد')
      const notLive = results?.find((r) => r.gatewayLive === false)
      if (notLive) {
        toast.warning('مسیر ۱ برای این نفر ثبت شد، ولی درگاه هنوز آن را فعال نمی‌داند — تا تنظیم سرور تکمیل نشود، پیام‌های او از مسیر ۱ رد می‌شوند.')
      }
      onOpenChange(false)
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const anyOwnerRouteNotLive = useMemo(
    () => Object.values(rows).some((r) => r.checked && r.route === 'CLAUDE_CODE_OWNER' && r.gatewayLive === false),
    [rows],
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>دسترسی دستیار — {member?.user.fullName}</DialogTitle>
          <DialogDescription>
            ایستگاه‌ها و مسیری که این نفر اجازه دارد از آن‌ها استفاده کند. فقط
            چیزی که این‌جا تیک بخورد در گفتگوی او دیده می‌شود.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">در حال بار شدن...</p>
          ) : (
            <div className="space-y-4">
              {ALL_STATIONS.map((station) => {
                const row = rows[station.id] ?? defaultRowState()
                return (
                  <div key={station.id} className="rounded-lg border p-3 space-y-3">
                    <label className="flex items-center gap-2.5 text-sm font-medium">
                      <Checkbox
                        checked={row.checked}
                        onCheckedChange={(checked) =>
                          setRows((r) => ({ ...r, [station.id]: { ...row, checked: checked === true } }))
                        }
                      />
                      {station.label}
                    </label>
                    {row.checked && (
                      <div className="grid grid-cols-2 gap-3 ps-6">
                        <div className="space-y-1.5">
                          <Label htmlFor={`route-${station.id}`}>مسیر</Label>
                          <Select
                            value={row.route}
                            onValueChange={(v) =>
                              setRows((r) => ({ ...r, [station.id]: { ...row, route: v as AiRouteValue } }))
                            }
                          >
                            <SelectTrigger id={`route-${station.id}`}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {(Object.keys(ROUTE_LABELS) as AiRouteValue[]).map((r) => (
                                <SelectItem key={r} value={r}>{ROUTE_LABELS[r]}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor={`cap-${station.id}`}>سقف روزانه (اختیاری)</Label>
                          <Input
                            id={`cap-${station.id}`}
                            dir="ltr"
                            type="number"
                            min={1}
                            placeholder="بدون سقف"
                            value={row.maxDailyMessages}
                            onChange={(e) =>
                              setRows((r) => ({ ...r, [station.id]: { ...row, maxDailyMessages: e.target.value } }))
                            }
                          />
                        </div>
                        {row.route === 'CLAUDE_CODE_OWNER' && row.gatewayLive === false && (
                          <p className="col-span-2 text-xs text-amber-600">
                            این دسترسی ثبت می‌شود، اما درگاه هنوز مسیر ۱ را برای او فعال نمی‌داند — تا تنظیم سرور تکمیل نشود، پیام‌های او از این مسیر رد خواهند شد.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
              {anyOwnerRouteNotLive && (
                <p className="text-xs text-muted-foreground">
                  نکته: فعال‌شدن مسیر ۱ برای کارمندان یک تنظیم سمت سرور است و با ذخیره‌ی این دیالوگ انجام نمی‌شود.
                </p>
              )}
            </div>
          )}
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saveMutation.isPending}>
            انصراف
          </Button>
          <Button
            variant="primary"
            disabled={saveMutation.isPending || !member}
            onClick={() => saveMutation.mutate()}
          >
            {saveMutation.isPending ? 'در حال ذخیره...' : 'ذخیره'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
