'use client'
// Source: apps/etebar/app/dashboard/suppliers/_components/supplier-form.tsx:1-45

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { branchSchema, type BranchFormValues } from './branch-schema'
import { Input, Label, Button, KeenIcon, Container, Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'

interface BranchFormProps {
  initialData?: { id: string; name: string; cityId: string; numberPrefix: string }
}

export function BranchForm({ initialData }: BranchFormProps) {
  const router = useRouter()
  const qc = useQueryClient()
  const isEdit = !!initialData?.id

  const { data: citiesData } = useQuery({
    queryKey: ['admin-cities-all'],
    queryFn: () => fetch('/api/admin/cities?limit=200').then(r => r.json()),
  })
  const cities: { id: string; name: string }[] = citiesData?.data ?? []

  const { register, handleSubmit, setValue, watch, formState: { errors, isSubmitting } } = useForm<BranchFormValues>({
    resolver: zodResolver(branchSchema),
    defaultValues: {
      name: initialData?.name ?? '',
      cityId: initialData?.cityId ?? '',
      numberPrefix: initialData?.numberPrefix ?? '',
    },
  })

  const cityId = watch('cityId')

  const mutation = useMutation({
    mutationFn: async (values: BranchFormValues) => {
      const url = isEdit ? `/api/admin/branches/${initialData!.id}` : '/api/admin/branches'
      const res = await fetch(url, {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'خطا')
      return json
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-branches'] })
      toast.success(isEdit ? 'شعبه ویرایش شد' : 'شعبه افزوده شد')
      router.push('/dashboard/admin/branches')
    },
    onError: (err: Error) => toast.error(err.message),
  })

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>{isEdit ? 'ویرایش شعبه' : 'افزودن شعبه'}</ToolbarTitle>
          </ToolbarHeading>
          <ToolbarActions>
            <Button variant="ghost" size="sm" type="button" onClick={() => router.push('/dashboard/admin/branches')}>
              <KeenIcon icon="arrow-right" className="me-1.5" />بازگشت
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="space-y-5 max-w-md">
          <div className="bg-card rounded-xl border border-border p-5 space-y-4">
            <div className="space-y-1.5">
              <Label>شهر</Label>
              <Select value={cityId} onValueChange={(v) => setValue('cityId', v)}>
                <SelectTrigger><SelectValue placeholder="انتخاب شهر..." /></SelectTrigger>
                <SelectContent>
                  {cities.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
              {errors.cityId && <p className="text-xs text-destructive">{errors.cityId.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="name">نام شعبه</Label>
              <Input id="name" {...register('name')} placeholder="مثال: شعبه مرکزی" />
              {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="numberPrefix">پیشوند شماره بارنامه</Label>
              <Input id="numberPrefix" {...register('numberPrefix')} dir="ltr" className="text-left" placeholder="مثال: TH01" />
              <p className="text-xs text-muted-foreground">یکتا در کل سامانه — پس از ثبت بارنامه قابل تغییر نیست</p>
              {errors.numberPrefix && <p className="text-xs text-destructive">{errors.numberPrefix.message}</p>}
            </div>
          </div>
          <Button type="submit" disabled={isSubmitting || mutation.isPending}>
            {isSubmitting || mutation.isPending ? 'در حال ذخیره...' : isEdit ? 'ذخیره تغییرات' : 'افزودن شعبه'}
          </Button>
        </form>
      </Container>
    </>
  )
}
