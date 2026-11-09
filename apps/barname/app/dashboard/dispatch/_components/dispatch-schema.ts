// Source: rule 3 — zod schema colocated with form (apps/barname/app/dashboard/admin/users/_components/user-schema.ts)
import { z } from 'zod'

export const dispatchFormSchema = z.object({
  vehicle: z.string().min(1, 'مشخصات خودرو الزامی است'),
  driverName: z.string().min(1, 'نام راننده الزامی است'),
  tripDate: z.string().min(1, 'تاریخ اعزام الزامی است'),
})

export type DispatchFormValues = z.infer<typeof dispatchFormSchema>
