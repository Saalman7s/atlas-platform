// Source: apps/mizban/components/layouts/footer/footer.tsx
'use client'

import { Container } from '@atlas/ui'
import { branding } from '@/config/branding'

export function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="footer">
      <Container>
        <div className="flex flex-col md:flex-row justify-center md:justify-between items-center gap-3 py-5">
          <div className="flex order-2 md:order-1 gap-2 font-normal text-sm">
            <span className="text-muted-foreground">{currentYear} &copy;</span>
            <span className="text-secondary-foreground hover:text-primary">
              {branding.name} — {branding.tagline}
            </span>
          </div>
          <nav className="flex order-1 md:order-2 gap-4 font-normal text-sm text-muted-foreground">
            <span className="hover:text-primary">داشبورد</span>
            <span className="hover:text-primary">تنظیمات</span>
            <span className="hover:text-primary">پشتیبانی</span>
          </nav>
        </div>
      </Container>
    </footer>
  )
}
