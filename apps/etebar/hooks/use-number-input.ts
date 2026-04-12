import { useState } from 'react'
import { toLatinDigits, formatNumberInput } from '@/lib/utils/format'

export function useNumberInput(initialValue: number = 0) {
  const [display, setDisplay] = useState(initialValue > 0 ? formatNumberInput(initialValue) : '')

  function onChange(raw: string) {
    const latin = toLatinDigits(raw)
    const digits = latin.replace(/[^0-9]/g, '')
    const num = digits === '' ? 0 : parseInt(digits, 10)
    setDisplay(num > 0 ? formatNumberInput(num) : '')
    return num
  }

  function reset(value: number = 0) {
    setDisplay(value > 0 ? formatNumberInput(value) : '')
  }

  return { display, onChange, reset }
}
