// Source: apps/mizban/hooks/use-reception.ts (الگوی react-query mutation)
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { GateExitValues, RegisterEntryValues, ScanCardValues } from '@/lib/validations/gate'

export function useRegisterEntry() {
  return useMutation({
    mutationFn: async (data: RegisterEntryValues) => {
      const res = await fetch('/api/gate/entries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'خطا در ثبت ورود')
      return json
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useScanCard() {
  return useMutation({
    mutationFn: async (data: ScanCardValues) => {
      const res = await fetch('/api/gate/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'خطا در اسکن کارت')
      return json
    },
  })
}

export function useGateExit() {
  return useMutation({
    mutationFn: async (data: GateExitValues) => {
      const res = await fetch('/api/gate/exits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'خطا در ثبت خروج')
      return json
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
