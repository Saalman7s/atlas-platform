import { z } from 'zod';
import { getPasswordSchema } from './password-schema';

export const getSignupSchema = () => {
  return z
    .object({
      name: z
        .string()
        .min(2, { message: 'نام باید حداقل ۲ کاراکتر باشد' })
        .min(1, { message: 'نام الزامی است' }),
      email: z
        .string()
        .email({ message: 'آدرس ایمیل معتبر وارد کنید' })
        .min(1, { message: 'ایمیل الزامی است' }),
      password: getPasswordSchema(),
      passwordConfirmation: z.string().min(1, {
        message: 'تکرار رمز عبور الزامی است',
      }),
      accept: z.boolean().refine((val) => val === true, {
        message: 'پذیرش قوانین و مقررات الزامی است',
      }),
    })
    .refine((data) => data.password === data.passwordConfirmation, {
      message: 'رمز عبور و تکرار آن یکسان نیستند',
      path: ['passwordConfirmation'],
    });
};

export type SignupSchemaType = z.infer<ReturnType<typeof getSignupSchema>>;
