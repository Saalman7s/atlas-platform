// Hook for Persian number input with formatting
import { useState, useCallback } from 'react';

/**
 * تبدیل اعداد فارسی به انگلیسی
 */
function persianToEnglish(str: string): string {
  const persianNumbers = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  const arabicNumbers = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  
  let result = str;
  for (let i = 0; i < 10; i++) {
    result = result.replace(new RegExp(persianNumbers[i], 'g'), i.toString());
    result = result.replace(new RegExp(arabicNumbers[i], 'g'), i.toString());
  }
  return result;
}

/**
 * فرمت عدد با جداکننده هزارگان
 */
function formatNumber(num: number): string {
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/**
 * حذف جداکننده‌ها و تبدیل به عدد
 */
function parseNumber(str: string): number {
  const cleaned = persianToEnglish(str).replace(/[,،]/g, '');
  const num = parseInt(cleaned, 10);
  return isNaN(num) ? 0 : num;
}

interface UseNumberInputReturn {
  display: string;
  value: number;
  onChange: (input: string) => number;
  reset: () => void;
  setValue: (num: number) => void;
}

export function useNumberInput(initialValue: number = 0): UseNumberInputReturn {
  const [value, setValueState] = useState<number>(initialValue);
  const [display, setDisplay] = useState<string>(formatNumber(initialValue));

  const onChange = useCallback((input: string): number => {
    const num = parseNumber(input);
    setValueState(num);
    setDisplay(formatNumber(num));
    return num;
  }, []);

  const reset = useCallback(() => {
    setValueState(0);
    setDisplay('0');
  }, []);

  const setValue = useCallback((num: number) => {
    setValueState(num);
    setDisplay(formatNumber(num));
  }, []);

  return {
    display,
    value,
    onChange,
    reset,
    setValue,
  };
}
