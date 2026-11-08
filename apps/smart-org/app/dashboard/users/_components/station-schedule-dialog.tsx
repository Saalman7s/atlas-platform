// برنامه ایستگاهی OWNER — کارت m7 (SMO-M37).
// کلون از ai-access-dialog.tsx؛ GET/PUT /api/console/station-schedule (m5).
'use client'

import { useEffect, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ChevronUp, ChevronDown } from 'lucide-react'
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
import { Checkbox } from '@atlas/ui'
import type { MemberRow } from '../_hooks'
import { WEEKDAY_LABELS_FA } from '@/lib/console/station-move/weekday'

interface StationRef {
  id: string
  label: string
}

interface DayState {
  /** Checked stations in priority order (== the `stations` column). */
  stations: string[]
  autoMove: boolean
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  member: MemberRow | null
}

type QueryResult =
  | { noLinuxUser: true; schedule: null; stationsOfInstance: StationRef[] }
  | { noLinuxUser: false; schedule: DayState[]; stationsOfInstance: StationRef[] }

export function StationScheduleDialog({ open, onOpenChange, member }: Props) {
  const qc = useQueryClient()
  const [days, setDays] = useState<DayState[]>([])
  const [saveError, setSaveError] = useState<string | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['station-schedule', member?.user.id],
    queryFn: async (): Promise<QueryResult> => {
      const res = await fetch(`/api/console/station-schedule?userId=${member?.user.id}`)
      const json = await res.json()
      if (!res.ok) {
        // 404 when user has no linuxUser — show notice, not an error
        if (res.status === 404) {
          return { noLinuxUser: true, schedule: null, stationsOfInstance: [] }
        }
        throw new Error(json.error || 'خطا در دریافت برنامه ایستگاهی')
      }
      const raw = json.data as {
        schedule: Array<{ weekday: number; stations: string[]; autoMove: boolean }>
        stationsOfInstance: StationRef[]
      }
      const schedule: DayState[] = raw.schedule.map((r) => ({
        stations: r.stations,
        autoMove: r.autoMove,
      }))
      return { noLinuxUser: false, schedule, stationsOfInstance: raw.stationsOfInstance }
    },
    enabled: open && !!member?.user.id,
  })

  useEffect(() => {
    if (!open) {
      setSaveError(null)
      return
    }
    if (data && !data.noLinuxUser && data.schedule) {
      setDays(data.schedule)
    }
  }, [open, data])

  const instanceStations: StationRef[] = data?.stationsOfInstance ?? []
  const noLinuxUser = data?.noLinuxUser ?? false

  function toggleStation(dayIdx: number, stationId: string) {
    setDays((prev) => {
      const next = [...prev]
      const day = { ...next[dayIdx] }
      if (day.stations.includes(stationId)) {
        day.stations = day.stations.filter((s) => s !== stationId)
      } else {
        day.stations = [...day.stations, stationId]
      }
      next[dayIdx] = day
      return next
    })
  }

  function moveUp(dayIdx: number, stationId: string) {
    setDays((prev) => {
      const next = [...prev]
      const day = { ...next[dayIdx] }
      const idx = day.stations.indexOf(stationId)
      if (idx <= 0) return prev
      const arr = [...day.stations]
      ;[arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]]
      day.stations = arr
      next[dayIdx] = day
      return next
    })
  }

  function moveDown(dayIdx: number, stationId: string) {
    setDays((prev) => {
      const next = [...prev]
      const day = { ...next[dayIdx] }
      const idx = day.stations.indexOf(stationId)
      if (idx < 0 || idx >= day.stations.length - 1) return prev
      const arr = [...day.stations]
      ;[arr[idx], arr[idx + 1]] = [arr[idx + 1], arr[idx]]
      day.stations = arr
      next[dayIdx] = day
      return next
    })
  }

  function toggleAutoMove(dayIdx: number) {
    setDays((prev) => {
      const next = [...prev]
      next[dayIdx] = { ...next[dayIdx], autoMove: !next[dayIdx].autoMove }
      return next
    })
  }

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!member) return
      const res = await fetch('/api/console/station-schedule', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: member.user.id,
          days: days.map((d, i) => ({ weekday: i, stations: d.stations, autoMove: d.autoMove })),
        }),
      })
      if (!res.ok) {
        const e = await res.json()
        throw new Error(e.error || 'خطا در ذخیره‌ی برنامه ایستگاهی')
      }
    },
    onSuccess: () => {
      setSaveError(null)
      qc.invalidateQueries({ queryKey: ['station-schedule', member?.user.id] })
      toast.success('برنامه ایستگاهی به‌روزرسانی شد')
      onOpenChange(false)
    },
    onError: (e: Error) => {
      setSaveError(e.message)
      toast.error(e.message)
    },
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>ایستگاه‌های روزانه — {member?.user.fullName}</DialogTitle>
          <DialogDescription>
            اولویت ایستگاه‌های هر روز هفته را تنظیم کنید.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">در حال بار شدن...</p>
          ) : noLinuxUser ? (
            <p className="text-sm text-muted-foreground">این کاربر لینوکس‌یوزر ندارد و برنامه ایستگاهی برای او تنظیم نمی‌شود.</p>
          ) : (
            <div className="space-y-3">
              {WEEKDAY_LABELS_FA.map((dayLabel, dayIdx) => {
                const day = days[dayIdx] ?? { stations: [], autoMove: true }
                // Checked stations in priority order, then unchecked
                const checkedStations = day.stations
                  .map((id) => instanceStations.find((s) => s.id === id))
                  .filter((s): s is StationRef => s !== undefined)
                const uncheckedStations = instanceStations.filter((s) => !day.stations.includes(s.id))
                const allInOrder = [...checkedStations, ...uncheckedStations]

                return (
                  <div key={dayIdx} className="rounded-lg border p-3 space-y-2">
                    <p className="text-sm font-medium">{dayLabel}</p>
                    {allInOrder.length > 0 && (
                      <div className="space-y-1.5">
                        {allInOrder.map((station) => {
                          const isChecked = day.stations.includes(station.id)
                          const posInChecked = day.stations.indexOf(station.id)
                          return (
                            <div key={station.id} className="flex items-center gap-2">
                              <Checkbox
                                checked={isChecked}
                                onCheckedChange={() => toggleStation(dayIdx, station.id)}
                              />
                              <span className="text-sm flex-1">{station.label}</span>
                              {isChecked && (
                                <div className="flex gap-0.5">
                                  <Button
                                    variant="ghost"
                                    mode="icon"
                                    size="sm"
                                    disabled={posInChecked === 0}
                                    onClick={() => moveUp(dayIdx, station.id)}
                                  >
                                    <ChevronUp className="size-3.5" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    mode="icon"
                                    size="sm"
                                    disabled={posInChecked === day.stations.length - 1}
                                    onClick={() => moveDown(dayIdx, station.id)}
                                  >
                                    <ChevronDown className="size-3.5" />
                                  </Button>
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )}
                    <label className="flex items-center gap-2 text-sm text-muted-foreground pt-1 border-t cursor-pointer">
                      <Checkbox
                        checked={day.autoMove}
                        onCheckedChange={() => toggleAutoMove(dayIdx)}
                      />
                      خودکار
                    </label>
                  </div>
                )
              })}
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
            disabled={saveMutation.isPending || !member || noLinuxUser}
            onClick={() => saveMutation.mutate()}
          >
            {saveMutation.isPending ? 'در حال ذخیره...' : 'ذخیره'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
