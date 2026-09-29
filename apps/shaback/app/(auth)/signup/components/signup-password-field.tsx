import { Control } from 'react-hook-form';
import { Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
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

interface SignupPasswordFieldProps {
  t: (key: string) => string;
  control: Control<SignupSchemaType>;
  name: 'password' | 'password_confirmation';
  label: string;
  placeholder: string;
  description?: string;
  visible: boolean;
  onToggleVisible: () => void;
}

export function SignupPasswordField({
  t,
  control,
  name,
  label,
  placeholder,
  description,
  visible,
  onToggleVisible,
}: SignupPasswordFieldProps) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <div className="relative">
            <Input placeholder={placeholder} type={visible ? 'text' : 'password'} {...field} />
            <Button
              type="button"
              variant="ghost"
              mode="icon"
              size="sm"
              onClick={onToggleVisible}
              className="absolute end-0 top-1/2 -translate-y-1/2 h-7 w-7 me-1.5 bg-transparent!"
              aria-label={
                visible ? t('auth.signup.hidePassword') : t('auth.signup.showPassword')
              }
            >
              {visible ? (
                <EyeOff className="size-4 text-muted-foreground" />
              ) : (
                <Eye className="size-4 text-muted-foreground" />
              )}
            </Button>
          </div>
          {description && <FormDescription>{description}</FormDescription>}
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
