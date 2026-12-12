import { z } from 'zod'

export const createKhademDepartmentSchema = z.object({
  name: z.string().trim().min(2, 'نام باید حداقل ۲ کاراکتر باشد').max(150),
  parentId: z.string().optional().nullable(),
})

export type CreateKhademDepartmentValues = z.infer<typeof createKhademDepartmentSchema>

export const updateKhademDepartmentSchema = z.object({
  name: z.string().trim().min(2, 'نام باید حداقل ۲ کاراکتر باشد').max(150).optional(),
  active: z.boolean().optional(),
})

export type UpdateKhademDepartmentValues = z.infer<typeof updateKhademDepartmentSchema>

export const setKhademDepartmentSupervisorSchema = z.object({
  supervisorId: z.string().nullable(),
})

export type SetKhademDepartmentSupervisorValues = z.infer<typeof setKhademDepartmentSupervisorSchema>
