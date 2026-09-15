'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { PersonnelFormValues } from '@/lib/validations/personnel'

export interface PersonnelListParams {
  page?: number
  limit?: number
  search?: string
  status?: string
  department?: string
  employmentType?: string
  roster?: string
  attendance?: string
  identity?: string
  sortBy?: string
  sortOrder?: string
}

async function fetchPersonnelList(params: PersonnelListParams) {
  const qs = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => { if (v) qs.set(k, String(v)) })
  const res = await fetch(`/api/personnel?${qs}`)
  if (!res.ok) throw new Error('خطا در دریافت لیست پرسنل')
  return res.json()
}

async function fetchPersonnel(id: string) {
  const res = await fetch(`/api/personnel/${id}`)
  if (!res.ok) throw new Error('پرسنل یافت نشد')
  return res.json()
}

async function createPersonnel(data: PersonnelFormValues) {
  const res = await fetch('/api/personnel', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
  const json = await res.json()
  if (!res.ok) throw new Error(json.error ?? 'خطا در ثبت پرسنل')
  return json
}

async function updatePersonnel(id: string, data: PersonnelFormValues) {
  const res = await fetch(`/api/personnel/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
  const json = await res.json()
  if (!res.ok) throw new Error(json.error ?? 'خطا در ویرایش پرسنل')
  return json
}

async function deletePersonnel(id: string) {
  const res = await fetch(`/api/personnel/${id}`, { method: 'DELETE' })
  const json = await res.json()
  if (!res.ok) throw new Error(json.error ?? 'خطا در حذف پرسنل')
  return json
}

export function usePersonnelList(params: PersonnelListParams) {
  return useQuery({ queryKey: ['personnel', params], queryFn: () => fetchPersonnelList(params) })
}

export function usePersonnel(id: string) {
  return useQuery({ queryKey: ['personnel', id], queryFn: () => fetchPersonnel(id), enabled: !!id })
}

export function useCreatePersonnel() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: createPersonnel,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['personnel'] }),
  })
}

export function useUpdatePersonnel() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: PersonnelFormValues }) => updatePersonnel(id, data),
    onSuccess: (_r, { id }) => {
      qc.invalidateQueries({ queryKey: ['personnel'] })
      qc.invalidateQueries({ queryKey: ['personnel', id] })
    },
  })
}

export function useDeletePersonnel() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: deletePersonnel,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['personnel'] }),
  })
}

async function patchPersonnel(id: string, data: Record<string, unknown>) {
  const res = await fetch(`/api/personnel/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
  const json = await res.json()
  if (!res.ok) throw new Error(json.error ?? 'خطا در ویرایش پرسنل')
  return json
}

export function usePatchPersonnel() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Record<string, unknown> }) => patchPersonnel(id, data),
    onSuccess: (_r, { id }) => {
      qc.invalidateQueries({ queryKey: ['personnel'] })
      qc.invalidateQueries({ queryKey: ['personnel', id] })
    },
  })
}
