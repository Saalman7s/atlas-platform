import { z } from 'zod';
import type { TFunction } from 'i18next';

export const getSignupSchema = (t: TFunction) => {
  return z
    .object({
      first_name: z
        .string()
        .min(2, { message: t('auth.signupSchema.firstNameMin') })
        .min(1, { message: t('auth.signupSchema.firstNameRequired') }),
      last_name: z
        .string()
        .optional(),
      password: z
        .string()
        .min(8, { message: t('auth.signupSchema.passwordMin') })
        .regex(/[A-Za-z]/, { message: t('auth.signupSchema.passwordNeedsLetter') })
        .regex(/\d/, { message: t('auth.signupSchema.passwordNeedsDigit') }),
      password_confirmation: z.string().min(1, {
        message: t('auth.signupSchema.passwordConfirmationRequired'),
      }),
      referralCode: z.string().optional(),
    })
    .refine((data) => data.password === data.password_confirmation, {
      message: t('auth.signupSchema.passwordMismatch'),
      path: ['password_confirmation'],
    });
};

export type SignupSchemaType = z.infer<ReturnType<typeof getSignupSchema>>;

export type CompleteProfileRequest = {
  first_name: string;
  last_name?: string;
  password: string;
};
