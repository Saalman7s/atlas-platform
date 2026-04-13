import * as React from 'react'

export function PrintDocument({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children: React.ReactNode
}) {
  return (
    <div dir="rtl" className="mx-auto w-full max-w-4xl bg-white p-6 text-black print:max-w-none print:p-0">
      <style>{`
        @media print {
          @page { size: A4; margin: 12mm; }
          .print-hidden { display: none !important; }
        }
      `}</style>
      <header className="mb-8 border-b border-black/20 pb-4 text-center">
        <h1 className="text-2xl font-bold">{title}</h1>
        {subtitle ? <p className="mt-2 text-sm text-black/70">{subtitle}</p> : null}
      </header>
      {children}
    </div>
  )
}

export function PrintSection({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="mb-6">
      <h2 className="mb-3 text-base font-semibold">{title}</h2>
      <div className="rounded-lg border border-black/15 p-4">{children}</div>
    </section>
  )
}
