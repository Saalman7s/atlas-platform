// Source: apps/bonyad-roshd/hooks/use-survey-topics.ts (الگوی react-query)
'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import type { GrowthClubView, GrowthTrackView } from '@/lib/roshdaneh/service'

async function readJson<T>(response: Response, fallback: string): Promise<T> {
  const body = await response.json().catch(() => ({}))
  if (!response.ok || body.success === false) throw new Error(body.error || fallback)
  return body.data as T
}

export function useGrowthTracks() {
  return useQuery({
    queryKey: ['growth-tracks'],
    queryFn: async () => readJson<GrowthTrackView[]>(await fetch('/api/roshdaneh/tracks'), 'خطا در دریافت مسیرهای رشد'),
  })
}

export function useEnrollTrack() {
  const queryClient = useQueryClient()
  const router = useRouter()
  return useMutation({
    mutationFn: async (trackId: string) =>
      readJson<GrowthTrackView[]>(
        await fetch('/api/roshdaneh/tracks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ trackId }),
        }),
        'ثبت‌نام در مسیر انجام نشد',
      ),
    onSuccess: (tracks) => {
      queryClient.setQueryData(['growth-tracks'], tracks)
      queryClient.invalidateQueries({ queryKey: ['growth-tracks'] })
      toast.success('در مسیر رشد ثبت‌نام شدید')
      router.refresh()
    },
    onError: (error: Error) => toast.error(error.message),
  })
}

export function useSetStepCompleted() {
  const queryClient = useQueryClient()
  const router = useRouter()
  return useMutation({
    mutationFn: async ({ stepId, completed }: { stepId: string; completed: boolean }) =>
      readJson<{ points: number; completedSteps: number; totalSteps: number; status: string }>(
        await fetch(`/api/roshdaneh/steps/${stepId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ completed }),
        }),
        'به‌روزرسانی گام انجام نشد',
      ),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['growth-tracks'] })
      toast.success(result.status === 'COMPLETED' ? 'مسیر رشد تکمیل شد 🎉' : completedMessage(result.completedSteps, result.totalSteps))
      router.refresh()
    },
    onError: (error: Error) => toast.error(error.message),
  })
}

function completedMessage(done: number, total: number) {
  return `گام ثبت شد (${done} از ${total})`
}

export function useGrowthClubs() {
  return useQuery({
    queryKey: ['growth-clubs'],
    queryFn: async () => readJson<GrowthClubView[]>(await fetch('/api/roshdaneh/clubs'), 'خطا در دریافت باشگاه‌ها'),
  })
}

export function useClubMembership() {
  const queryClient = useQueryClient()
  const router = useRouter()
  return useMutation({
    mutationFn: async ({ clubId, joined }: { clubId: string; joined: boolean }) =>
      readJson<{ joined: boolean }>(
        await fetch(`/api/roshdaneh/clubs/${clubId}`, { method: joined ? 'DELETE' : 'POST' }),
        joined ? 'خروج از باشگاه انجام نشد' : 'عضویت در باشگاه انجام نشد',
      ),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['growth-clubs'] })
      toast.success(result.joined ? 'عضو باشگاه شدید' : 'از باشگاه خارج شدید')
      router.refresh()
    },
    onError: (error: Error) => toast.error(error.message),
  })
}
