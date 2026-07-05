'use client';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Label } from '../ui/label';
import { cn } from '../../lib/utils';
import { IRAN_PROVINCES } from '../../data/iran-provinces';

export interface ProvinceCitySelectProps {
  province: string;
  city: string;
  onProvinceChange: (province: string) => void;
  onCityChange: (city: string) => void;
  provinceLabel?: string;
  cityLabel?: string;
  provinceError?: string;
  cityError?: string;
  disabled?: boolean;
  className?: string;
}

export function ProvinceCitySelect({
  province,
  city,
  onProvinceChange,
  onCityChange,
  provinceLabel = 'استان',
  cityLabel = 'شهر',
  provinceError,
  cityError,
  disabled,
  className,
}: ProvinceCitySelectProps) {
  const cities = IRAN_PROVINCES.find((p) => p.name === province)?.cities ?? [];

  function handleProvinceChange(value: string) {
    onProvinceChange(value);
    onCityChange('');
  }

  return (
    <div className={cn('grid grid-cols-2 gap-4', className)}>
      <div className="space-y-1.5">
        <Label>{provinceLabel}</Label>
        <Select value={province} onValueChange={handleProvinceChange} disabled={disabled}>
          <SelectTrigger>
            <SelectValue placeholder="انتخاب استان..." />
          </SelectTrigger>
          <SelectContent>
            {IRAN_PROVINCES.map((p) => (
              <SelectItem key={p.name} value={p.name}>{p.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {provinceError && <p className="text-destructive text-xs mt-1">{provinceError}</p>}
      </div>
      <div className="space-y-1.5">
        <Label>{cityLabel}</Label>
        <Select value={city} onValueChange={onCityChange} disabled={disabled || !province}>
          <SelectTrigger>
            <SelectValue placeholder={province ? 'انتخاب شهر...' : 'ابتدا استان را انتخاب کنید'} />
          </SelectTrigger>
          <SelectContent>
            {cities.map((c) => (
              <SelectItem key={c} value={c}>{c}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {cityError && <p className="text-destructive text-xs mt-1">{cityError}</p>}
      </div>
    </div>
  );
}
