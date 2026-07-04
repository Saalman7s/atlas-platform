// Source: apps/etebar/app/dashboard/introductions/[id]/print/print-button.tsx
'use client'

export function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground hover:bg-primary/90"
    >
      چاپ قبض
    </button>
  )
}
