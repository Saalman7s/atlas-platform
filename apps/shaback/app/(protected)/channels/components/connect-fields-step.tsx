'use client';

import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export type ConnectFieldType = 'text' | 'password' | 'textarea' | 'select';

interface ConnectFieldOption {
  value: string;
  label: string;
}

export interface ConnectField {
  name: string;
  label: string;
  placeholder?: string;
  description?: string;
  type: ConnectFieldType;
  options?: ConnectFieldOption[];
  required?: boolean;
}

interface ConnectFieldsStepProps {
  fields: ConnectField[];
  values: Record<string, string>;
  onChange: (name: string, value: string) => void;
}

export function ConnectFieldsStep({
  fields,
  values,
  onChange,
}: ConnectFieldsStepProps) {
  const renderField = (field: ConnectField) => {
    const value = values[field.name] ?? '';

    if (field.type === 'textarea') {
      return (
        <Textarea
          id={field.name}
          placeholder={field.placeholder}
          rows={4}
          value={value}
          onChange={(event) => onChange(field.name, event.target.value)}
        />
      );
    }

    if (field.type === 'select') {
      return (
        <Select
          value={value}
          onValueChange={(nextValue) => onChange(field.name, nextValue)}
        >
          <SelectTrigger id={field.name}>
            <SelectValue placeholder={field.placeholder} />
          </SelectTrigger>
          <SelectContent>
            {(field.options ?? []).map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    }

    return (
      <Input
        id={field.name}
        type={field.type === 'password' ? 'password' : 'text'}
        placeholder={field.placeholder}
        value={value}
        onChange={(event) => onChange(field.name, event.target.value)}
      />
    );
  };

  return (
    <div className="grid gap-4">
      {fields.map((field) => (
        <div key={field.name} className="grid gap-1.5">
          <div className="flex items-center flex-wrap lg:flex-nowrap gap-2.5">
            <Label htmlFor={field.name} className="flex w-full max-w-56">
              {field.label}
              {field.required && <span className="text-destructive"> *</span>}
            </Label>
            <div className="grow">{renderField(field)}</div>
          </div>
          {field.description && (
            <span className="text-xs text-muted-foreground ps-0 lg:ps-56">
              {field.description}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
