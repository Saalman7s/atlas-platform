'use client'
// Source: apps/etebar/app/dashboard/suppliers/_components/supplier-form.tsx:1-45

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { tariffSchema, tariffEditSchema, type TariffFormValues, type TariffEditValues } from './tariff-schema'
import { Input, Label, Button, KeenIcon, Container, Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'

type TariffInit = { id: string; originCityId: string; destCityId: string; perUnitAmount: number; originCity: { name: string }; destCity: { name: string } }

function useCities() {
  const { data } = useQuery({
    queryKey: ['admin-cities-all'],
    queryFn: () => fetch('/api/admin/cities?limit=200').then(r => r.json()),
  })
  return (data?.data ?? []) as { id: string; name: string }[]
}

function FormShell({ title, subtitle, onBack, children }: { title: string; subtitle?: string; onBack: () => void; children: React.ReactNode }) {
  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>{title}</ToolbarTitle>
            {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
          </ToolbarHeading>
          <ToolbarActions>
            <Button variant="ghost" size="sm" type="button" onClick={onBack}>
              <KeenIcon icon="arrow-right" className="me-1.5" />بازگشت
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>{children}</Container>
    </>
  )
}

function CreateTariffForm({ onCancel }: { onCancel: () => void }) {
  const qc = useQueryClient()
  const router = useRouter()
  const cities = useCities()

  const { register, handleSubmit, setValue, watch, formState: { errors, isSubmitting } } = useForm<TariffFormValues>({
    resolver: zodResolver(tariffSchema) as any,
    defaultValues: { originCityId: '', destCityId: '', perUnitAmount: 0 },
  })

  const mutation = useMutation({
    mutationFn: async (values: TariffFormValues) => {
      const res = await fetch('/api/admin/tariffs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(values) })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'خطا')
      return json
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-tariffs'] }); toast.success('تعرفه افزوده شد'); router.push('/dashboard/admin/tariffs') },
    onError: (err: Error) => toast.error(err.message),
  })

  return (
    <form onSubmit={handleSubmit((v) => mutation.mutate(v as TariffFormValues))} className="space-y-5 max-w-md">
      <div className="bg-card rounded-xl border border-border p-5 space-y-4">
        <div className="space-y-1.5">
          <Label>شهر مبدأ</Label>
          <Select value={watch('originCityId')} onValueChange={(v) => setValue('originCityId', v)}>
            <SelectTrigger><SelectValue placeholder="انتخاب شهر مبدأ..." /></SelectTrigger>
            <SelectContent>{cities.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
          </Select>
          {errors.originCityId && <p className="text-xs text-destructive">{errors.originCityId.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label>شهر مقصد</Label>
          <Select value={watch('destCityId')} onValueChange={(v) => setValue('destCityId', v)}>
            <SelectTrigger><SelectValue placeholder="انتخاب شهر مقصد..." /></SelectTrigger>
            <SelectContent>{cities.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
          </Select>
          {errors.destCityId && <p className="text-xs text-destructive">{errors.destCityId.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="perUnitAmount">مبلغ تعرفه (ریال)</Label>
          <Input id="perUnitAmount" {...register('perUnitAmount')} dir="ltr" className="text-left" inputMode="numeric" placeholder="مثال: 150000" />
          {errors.perUnitAmount && <p className="text-xs text-destructive">{errors.perUnitAmount.message}</p>}
        </div>
      </div>
      <Button type="submit" disabled={isSubmitting || mutation.isPending}>
        {isSubmitting || mutation.isPending ? 'در حال ذخیره...' : 'افزودن تعرفه'}
      </Button>
    </form>
  )
}

function EditTariffForm({ initialData, onCancel }: { initialData: TariffInit; onCancel: () => void }) {
  const qc = useQueryClient()
  const router = useRouter()

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<TariffEditValues>({
    resolver: zodResolver(tariffEditSchema) as any,
    defaultValues: { perUnitAmount: initialData.perUnitAmount },
  })

  const mutation = useMutation({
    mutationFn: async (values: TariffEditValues) => {
      const res = await fetch(`/api/admin/tariffs/${initialData.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(values) })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'خطا')
      return json
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-tariffs'] }); toast.success('تعرفه ویرایش شد'); router.push('/dashboard/admin/tariffs') },
    onError: (err: Error) => toast.error(err.message),
  })

  return (
    <form onSubmit={handleSubmit((v) => mutation.mutate(v as TariffEditValues))} className="space-y-5 max-w-md">
      <div className="bg-card rounded-xl border border-border p-5 space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="perUnitAmount">مبلغ تعرفه (ریال)</Label>
          <Input id="perUnitAmount" {...register('perUnitAmount')} dir="ltr" className="text-left" inputMode="numeric" placeholder="مثال: 150000" />
          {errors.perUnitAmount && <p className="text-xs text-destructive">{errors.perUnitAmount.message}</p>}
        </div>
      </div>
      <Button type="submit" disabled={isSubmitting || mutation.isPending}>
        {isSubmitting || mutation.isPending ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
      </Button>
    </form>
  )
}

export function TariffForm({ initialData }: { initialData?: TariffInit }) {
  const router = useRouter()
  const isEdit = !!initialData?.id
  const subtitle = isEdit ? `${initialData!.originCity.name} → ${initialData!.destCity.name}` : undefined

  return (
    <FormShell title={isEdit ? 'ویرایش تعرفه' : 'افزودن تعرفه'} subtitle={subtitle} onBack={() => router.push('/dashboard/admin/tariffs')}>
      {isEdit
        ? <EditTariffForm initialData={initialData!} onCancel={() => router.push('/dashboard/admin/tariffs')} />
        : <CreateTariffForm onCancel={() => router.push('/dashboard/admin/tariffs')} />
      }
    </FormShell>
  )
}
