'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, ChevronsUpDown, Loader2, X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { Button } from '../ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '../ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { ScrollArea } from '../ui/scroll-area';

export interface AsyncComboboxOption {
  value: string;
  label: string;
  description?: string;
}

interface AsyncComboboxBaseSingle {
  multiple?: false;
  value: string;
  onChange: (value: string) => void;
}

interface AsyncComboboxBaseMultiple {
  multiple: true;
  value: string[];
  onChange: (value: string[]) => void;
}

type AsyncComboboxModeProps = AsyncComboboxBaseSingle | AsyncComboboxBaseMultiple;

export type AsyncComboboxProps = AsyncComboboxModeProps & {
  loadOptions: (q: string) => Promise<AsyncComboboxOption[]>;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  allowClear?: boolean;
  /** Label for the current value when options are not loaded yet. */
  initialLabel?: string;
  className?: string;
};

/** مقدار فعلی را به نمایش می‌گذارد — چه single چه multiple. */
function displayLabel(
  props: AsyncComboboxProps,
  cache: Map<string, string>,
): string | null {
  if (props.multiple) {
    const vals = props.value;
    if (vals.length === 0) return null;
    const labels = vals.map((v) => cache.get(v) ?? v);
    return labels.join('، ');
  } else {
    if (!props.value) return null;
    return cache.get(props.value) ?? props.initialLabel ?? props.value;
  }
}

/**
 * کامبوباکس async با جستجوی سرورسایدی (فیلتر روی سرور انجام می‌شود،
 * shouldFilter={false}). RTL-safe، debounce 250ms، پشتیبانی از single/multiple.
 */
export function AsyncCombobox(props: AsyncComboboxProps) {
  const {
    loadOptions,
    placeholder = 'انتخاب کنید…',
    searchPlaceholder = 'جستجو…',
    emptyText = 'موردی پیدا نشد.',
    disabled,
    allowClear,
    className,
  } = props;

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [options, setOptions] = useState<AsyncComboboxOption[]>([]);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** کش value→label برای نمایش مقدار انتخاب‌شده حتی پس از بسته‌شدن منو */
  const labelCache = useRef<Map<string, string>>(new Map());

  // هر بار که options می‌آید، کش را به‌روز می‌کنیم.
  useEffect(() => {
    for (const opt of options) {
      labelCache.current.set(opt.value, opt.label);
    }
  }, [options]);

  // بارگذاری اولیه: وقتی یک مقدار از قبل انتخاب است و کش خالی است.
  useEffect(() => {
    const hasValue = props.multiple
      ? props.value.length > 0
      : Boolean(props.value);
    if (!hasValue) return;
    // اگر label در کش نیست و initialLabel نیست، یک بار بارگذاری صورت می‌گیرد.
    const needLoad = props.multiple
      ? props.value.some((v) => !labelCache.current.has(v))
      : !labelCache.current.has(props.value) && !props.initialLabel;
    if (!needLoad) return;
    loadOptions('').then((res) => {
      for (const opt of res) {
        labelCache.current.set(opt.value, opt.label);
      }
      setOptions(res);
    }).catch(() => {/* بی‌صدا نادیده می‌گیریم */});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchOptions = useCallback(
    (q: string) => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(async () => {
        setLoading(true);
        try {
          const res = await loadOptions(q);
          setOptions(res);
        } catch {
          setOptions([]);
        } finally {
          setLoading(false);
        }
      }, 250);
    },
    [loadOptions],
  );

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next) {
      setQuery('');
      fetchOptions('');
    }
  }

  function handleQueryChange(q: string) {
    setQuery(q);
    fetchOptions(q);
  }

  function isSelected(val: string): boolean {
    if (props.multiple) return props.value.includes(val);
    return props.value === val;
  }

  function handleSelect(val: string) {
    if (props.multiple) {
      const next = isSelected(val)
        ? props.value.filter((v) => v !== val)
        : [...props.value, val];
      props.onChange(next);
    } else {
      props.onChange(isSelected(val) ? '' : val);
      setOpen(false);
    }
  }

  function handleClear(e: React.MouseEvent) {
    e.stopPropagation();
    if (props.multiple) {
      props.onChange([]);
    } else {
      props.onChange('');
    }
  }

  const label = displayLabel(props, labelCache.current);
  const hasValue = props.multiple ? props.value.length > 0 : Boolean(props.value);

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          mode="input"
          aria-expanded={open}
          disabled={disabled}
          className={cn('w-full justify-between', className)}
        >
          <span
            className={cn(
              'truncate',
              !hasValue && 'text-muted-foreground',
            )}
          >
            {hasValue ? label : placeholder}
          </span>
          <span className="flex items-center gap-1 shrink-0 ms-2">
            {allowClear && hasValue && (
              <X
                className="size-3.5 opacity-60 hover:opacity-100"
                onClick={handleClear}
              />
            )}
            <ChevronsUpDown className="size-4 opacity-50" />
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] p-0 min-w-[220px]">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder={searchPlaceholder}
            value={query}
            onValueChange={handleQueryChange}
          />
          <CommandList>
            <ScrollArea viewportClassName="max-h-[280px] [&>div]:block!">
              {loading && (
                <div className="flex items-center justify-center py-4 text-sm text-muted-foreground gap-2">
                  <Loader2 className="size-4 animate-spin" />
                  <span>در حال بارگذاری…</span>
                </div>
              )}
              {!loading && <CommandEmpty>{emptyText}</CommandEmpty>}
              {!loading && options.length > 0 && (
                <CommandGroup>
                  {options.map((opt) => (
                    <CommandItem
                      key={opt.value}
                      value={opt.value}
                      onSelect={handleSelect}
                    >
                      <div className="flex flex-col flex-1 min-w-0">
                        <span className="text-sm truncate">{opt.label}</span>
                        {opt.description && (
                          <span className="text-xs text-muted-foreground truncate">
                            {opt.description}
                          </span>
                        )}
                      </div>
                      {isSelected(opt.value) && (
                        <Check className="size-4 ms-2 shrink-0 text-primary" />
                      )}
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
            </ScrollArea>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
