import { z } from 'zod';

export const getSigninSchema = () => {
  return z.object({
    email: z
      .string()
      .email({ message: 'آدرس ایمیل معتبر وارد کنید' })
      .min(1, { message: 'ایمیل الزامی است' }),
    password: z
      .string()
      .min(6, { message: 'رمز عبور باید حداقل ۶ کاراکتر باشد' }),
    rememberMe: z.boolean().optional(),
  });
};

export type SigninSchemaType = z.infer<ReturnType<typeof getSigninSchema>>;
