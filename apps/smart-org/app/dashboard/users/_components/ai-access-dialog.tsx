// دسترسی دستیار (ایستگاه/مسیر هوش مصنوعی) — کارت ۱۷، اصلاح کارت ۴۴.
// کارت ۴۳ قاعده گذاشت که `StaffAiAccess.route` همیشه `CLAUDE_CODE_OWNER` است؛
// انتخاب‌گر مسیر حذف شد و route پیش از ارسال hardcode می‌شود.
// ردیف‌های قدیمی (route ≠ CLAUDE_CODE_OWNER) مثل «تیک‌نخورده» نشان داده می‌شوند.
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
import type { MemberRow } from '../_hooks'

// نگه داشته می‌شود چون GET سرور هنوز این مقادیر را برمی‌گرداند؛
// فقط برای تشخیص ردیف‌های قدیمی (legacy) استفاده می‌شود، نه نمایش.
type AiRouteValue = 'CLAUDE_CODE_OWNER' | 'ANTHROPIC_API' | 'OLLAMA'

// ایستگاه‌های واقعی این استقرار — هم‌نام `SMART_ORG_CLAUDE_STATIONS` ی `.env`.
const REAL_STATIONS = [
  { id: 'saeed', label: 'ایستگاه سعید' },
  { id: 'redman', label: 'ایستگاه redman' },
  { id: 'zeynali', label: 'ایستگاه zeynali' },
]
// شناسه‌ی رزرو استخر — درگاه خودش ایستگاه را انتخاب می‌کند.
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
  maxDailyMessages: string
  gatewayLive: boolean | null
}

function defaultRowState(): RowState {
  return { checked: false, maxDailyMessages: '', gatewayLive: null }
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  member: MemberRow | null
}

export function AiAccessDialog({ open, onOpenChange, member }: Props) {
  const qc = useQueryClient()
  const [rows, setRows] = useState<Record<string, RowState>>({})
  const [saveError, setSaveError] = useState<string | null>(null)
  // کارت ۶۰ — ستون `User.linuxUser`. این دیالوگ تنها جایی است که نقش
  // بیننده را می‌داند (`member` prop چیزی از نقش بیننده نمی‌گوید، و
  // `_hooks.ts`/`users-table.tsx` مال این کارت نیستند) پس `viewerRole` از
  // همین GET می‌آید، نه از جای دیگر.
  const [linuxUser, setLinuxUser] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['staff-ai-access', member?.id],
    queryFn: async () => {
      const res = await fetch(`/api/staff-access?membershipId=${member?.id}`)
      if (!res.ok) throw new Error('خطا در دریافت دسترسی‌ها')
      return res.json() as Promise<{
        success: boolean
        data: GrantRow[]
        linuxUser: string | null
        viewerRole: string
      }>
    },
    enabled: open && !!member?.id,
  })

  // فقط OWNER می‌تواند `linuxUser` را بنویسد (کارت ۶۰، غیرقابل‌مذاکره) —
  // ADMIN این بخش را فقط می‌بیند، غیرفعال.
  const isOwnerViewer = data?.viewerRole === 'OWNER'

  useEffect(() => {
    if (!open) {
      setSaveError(null)
      return
    }
    const next: Record<string, RowState> = {}
    for (const s of ALL_STATIONS) next[s.id] = defaultRowState()
    for (const g of data?.data ?? []) {
      // ردیف‌های legacy (route ≠ CLAUDE_CODE_OWNER) مثل «تیک‌نخورده» نشان
      // داده می‌شوند — دیالوگ را نمی‌شکنند.
      if (g.route !== 'CLAUDE_CODE_OWNER') continue
      next[g.station] = {
        checked: true,
        maxDailyMessages: g.maxDailyMessages != null ? String(g.maxDailyMessages) : '',
        gatewayLive: g.gatewayLive,
      }
    }
    setRows(next)
    setLinuxUser(data?.linuxUser ?? '')
  }, [open, data])

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!member) return
      const results: GrantRow[] = []
      for (const station of ALL_STATIONS.map((s) => s.id)) {
        // ردیف سرور: ممکن است route ی قدیمی داشته باشد؛ «قبلاً فعال» فقط
        // در صورتی است که route هم CLAUDE_CODE_OWNER باشد — سرور غیر آن
        // را با 400 رد می‌کند پس تکلیف را از دیالوگ حل می‌کنیم.
        const before = data?.data?.find((g) => g.station === station && g.route === 'CLAUDE_CODE_OWNER')
        const now = rows[station]
        if (!now) continue

        if (now.checked) {
          // route همیشه CLAUDE_CODE_OWNER ارسال می‌شود — کارت ۴۳ هر مقدار
          // دیگری را با 400 رد می‌کند.
          const res = await fetch('/api/staff-access', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              membershipId: member.id,
              station,
              route: 'CLAUDE_CODE_OWNER',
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

      // کارت ۶۰ — فقط وقتی بیننده OWNER است درخواست PATCH می‌رود؛ برای
      // ADMIN فیلد غیرفعال است و سرور هم ۴۰۳ می‌داد، پس اصلاً تلاش نمی‌کنیم.
      if (isOwnerViewer) {
        const res = await fetch('/api/staff-access', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ membershipId: member.id, linuxUser }),
        })
        if (!res.ok) {
          const e = await res.json()
          throw new Error(e.error || 'خطا در ذخیره‌ی کاربر لینوکس')
        }
      }

      return results
    },
    onSuccess: (results) => {
      setSaveError(null)
      qc.invalidateQueries({ queryKey: ['staff-ai-access', member?.id] })
      toast.success('دسترسی دستیار به‌روزرسانی شد')
      const notLive = results?.find((r) => r.gatewayLive === false)
      if (notLive) {
        toast.warning('مسیر ۱ برای این نفر ثبت شد، ولی درگاه هنوز آن را فعال نمی‌داند — تا تنظیم سرور تکمیل نشود، پیام‌های او از مسیر ۱ رد می‌شوند.')
      }
      onOpenChange(false)
    },
    onError: (e: Error) => {
      setSaveError(e.message)
      toast.error(e.message)
    },
  })

  const anyOwnerRouteNotLive = useMemo(
    () => Object.values(rows).some((r) => r.checked && r.gatewayLive === false),
    [rows],
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>دسترسی دستیار — {member?.user.fullName}</DialogTitle>
          <DialogDescription>
            ایستگاه‌ها و استخر فقط برای مسیر ۱ (Claude Code) هستند. فقط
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
                      <div className="ps-6 space-y-3">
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
                        {row.gatewayLive === false && (
                          <p className="text-xs text-amber-600">
                            این دسترسی ثبت می‌شود، اما درگاه هنوز مسیر ۱ را برای او فعال نمی‌داند — تا تنظیم سرور تکمیل نشود، پیام‌های او از این مسیر رد خواهند شد.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
              <div className="rounded-lg border p-3 space-y-1.5">
                <Label htmlFor="linux-user">کاربر لینوکس</Label>
                <Input
                  id="linux-user"
                  dir="ltr"
                  placeholder="مثلاً tech01"
                  value={linuxUser}
                  disabled={!isOwnerViewer}
                  onChange={(e) => setLinuxUser(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  {isOwnerViewer
                    ? 'خالی = این شخص دستگاهی ندارد.'
                    : 'فقط مالک محیط کاری می‌تواند کاربر لینوکس را تغییر دهد.'}
                </p>
              </div>
              {anyOwnerRouteNotLive && (
                <p className="text-xs text-muted-foreground">
                  نکته: فعال‌شدن مسیر ۱ برای کارمندان یک تنظیم سمت سرور است و با ذخیره‌ی این دیالوگ انجام نمی‌شود.
                </p>
              )}
              {saveError && (
                <p className="text-sm text-destructive rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2">
                  {saveError}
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
