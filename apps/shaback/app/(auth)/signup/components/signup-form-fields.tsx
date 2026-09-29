import { Control } from 'react-hook-form';
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { SignupSchemaType } from '../../forms/signup-schema';
import { SignupPasswordField } from './signup-password-field';

interface SignupFormFieldsProps {
  t: (key: string) => string;
  control: Control<SignupSchemaType>;
  passwordVisible: boolean;
  onTogglePasswordVisible: () => void;
  passwordConfirmationVisible: boolean;
  onTogglePasswordConfirmationVisible: () => void;
}

export function SignupFormFields({
  t,
  control,
  passwordVisible,
  onTogglePasswordVisible,
  passwordConfirmationVisible,
  onTogglePasswordConfirmationVisible,
}: SignupFormFieldsProps) {
  return (
    <>
      {/* First Name */}
      <FormField
        control={control}
        name="first_name"
        render={({ field }) => (
          <FormItem>
            <FormLabel>{t('auth.signup.firstNameLabel')}</FormLabel>
            <FormControl>
              <Input placeholder={t('auth.signup.firstNamePlaceholder')} {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      {/* Last Name */}
      <FormField
        control={control}
        name="last_name"
        render={({ field }) => (
          <FormItem>
            <FormLabel>{t('auth.signup.lastNameLabel')}</FormLabel>
            <FormControl>
              <Input placeholder={t('auth.signup.lastNamePlaceholder')} {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      {/* Password */}
      <SignupPasswordField
        t={t}
        control={control}
        name="password"
        label={t('auth.signup.passwordLabel')}
        placeholder={t('auth.signup.passwordPlaceholder')}
        description={t('auth.signup.passwordHint')}
        visible={passwordVisible}
        onToggleVisible={onTogglePasswordVisible}
      />

      {/* Password Confirmation */}
      <SignupPasswordField
        t={t}
        control={control}
        name="password_confirmation"
        label={t('auth.signup.confirmPasswordLabel')}
        placeholder={t('auth.signup.confirmPasswordPlaceholder')}
        visible={passwordConfirmationVisible}
        onToggleVisible={onTogglePasswordConfirmationVisible}
      />

      {/* Referral Code */}
      <FormField
        control={control}
        name="referralCode"
        render={({ field }) => (
          <FormItem>
            <FormLabel>{t('auth.signup.referralLabel')}</FormLabel>
            <FormControl>
              <Input placeholder={t('auth.signup.referralPlaceholder')} {...field} />
            </FormControl>
            <FormDescription>{t('auth.signup.referralHint')}</FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
    </>
  );
}
