'use client'
// Source: apps/etebar/app/dashboard/suppliers/_components/supplier-form.tsx:1-45 (useForm+zodResolver pattern)

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { citySchema, type CityFormValues } from './city-schema'
import { Input, Label, Button, KeenIcon, Container, Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'

interface CityFormProps {
  initialData?: { id: string; name: string }
}

export function CityForm({ initialData }: CityFormProps) {
  const router = useRouter()
  const qc = useQueryClient()
  const isEdit = !!initialData?.id

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<CityFormValues>({
    resolver: zodResolver(citySchema),
    defaultValues: { name: initialData?.name ?? '' },
  })

  const mutation = useMutation({
    mutationFn: async (values: CityFormValues) => {
      const url = isEdit ? `/api/admin/cities/${initialData!.id}` : '/api/admin/cities'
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
      qc.invalidateQueries({ queryKey: ['admin-cities'] })
      toast.success(isEdit ? 'شهر ویرایش شد' : 'شهر افزوده شد')
      router.push('/dashboard/admin/cities')
    },
    onError: (err: Error) => toast.error(err.message),
  })

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>{isEdit ? 'ویرایش شهر' : 'افزودن شهر'}</ToolbarTitle>
          </ToolbarHeading>
          <ToolbarActions>
            <Button variant="ghost" size="sm" type="button" onClick={() => router.push('/dashboard/admin/cities')}>
              <KeenIcon icon="arrow-right" className="me-1.5" />بازگشت
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="space-y-5 max-w-md">
          <div className="bg-card rounded-xl border border-border p-5 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="name">نام شهر</Label>
              <Input id="name" {...register('name')} placeholder="مثال: تهران" />
              {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>
          </div>
          <Button type="submit" disabled={isSubmitting || mutation.isPending}>
            {isSubmitting || mutation.isPending ? 'در حال ذخیره...' : isEdit ? 'ذخیره تغییرات' : 'افزودن شهر'}
          </Button>
        </form>
      </Container>
    </>
  )
}
