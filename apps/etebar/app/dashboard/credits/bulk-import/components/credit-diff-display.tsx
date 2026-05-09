// Source: Custom component for credit difference visualization

'use client'

import { KeenIcon } from '@/components/ui/keenicons'

interface CreditDiffDisplayProps {
  oldValue: number
  newValue: number
}

export function CreditDiffDisplay({ oldValue, newValue }: CreditDiffDisplayProps) {
  const diff = newValue - oldValue
  const isIncrease = diff > 0
  const isDecrease = diff < 0
  const isUnchanged = diff === 0

  const formatCurrency = (value: number) => {
    return value.toLocaleString('fa-IR')
  }

  if (isUnchanged) {
    return (
      <div className="flex items-center gap-2 text-muted-foreground">
        <span className="font-medium">{formatCurrency(oldValue)}</span>
        <span className="text-xs">ریال</span>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2">
      <span className="text-muted-foreground line-through text-sm">
        {formatCurrency(oldValue)}
      </span>
      <KeenIcon 
        icon="arrow-left" 
        className="text-muted-foreground text-sm"
      />
      <span className="font-medium">{formatCurrency(newValue)}</span>
      <span className="text-xs text-muted-foreground">ریال</span>
      <div
        className={`flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${
          isIncrease
            ? 'bg-success/10 text-success'
            : 'bg-destructive/10 text-destructive'
        }`}
      >
        <KeenIcon
          icon={isIncrease ? 'arrow-up' : 'arrow-down'}
          className="text-sm"
        />
        <span>{formatCurrency(Math.abs(diff))}</span>
      </div>
    </div>
  )
}
