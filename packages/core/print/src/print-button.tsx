'use client'

import * as React from 'react'

export function PrintButton({
  children = 'چاپ',
  className = '',
}: {
  children?: React.ReactNode
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className={className}
    >
      {children}
    </button>
  )
}
