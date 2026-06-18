// Source: vendor/metronic/.../app/(auth)/forms/signin-schema.ts
import { z } from 'zod';

export const getSigninSchema = () => {
  return z.object({
    email: z
      .string()
      .min(1, { message: 'ایمیل یا موبایل الزامی است.' }),
    password: z
      .string()
      .min(6, { message: 'رمز عبور باید حداقل ۶ کاراکتر باشد.' })
      .min(1, { message: 'رمز عبور الزامی است.' }),
    rememberMe: z.boolean().optional(),
  });
};

export type SigninSchemaType = z.infer<ReturnType<typeof getSigninSchema>>;
