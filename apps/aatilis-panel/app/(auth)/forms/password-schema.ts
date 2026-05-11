import { z } from 'zod';

export const getPasswordSchema = (minLength = 6) => {
  return z.string().min(minLength, {
    message: `رمز عبور باید حداقل ${minLength} کاراکتر باشد`,
  });
};
