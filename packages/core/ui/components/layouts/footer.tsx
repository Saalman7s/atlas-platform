'use client'

import { ReactNode } from 'react'
import { Container } from '../common/container'

interface FooterProps {
  copyrightText: string
  nav?: ReactNode
}

export function Footer({ copyrightText, nav }: FooterProps) {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="footer">
      <Container>
        <div className="flex flex-col md:flex-row justify-center md:justify-between items-center gap-3 py-5">
          <div className="flex order-2 md:order-1 gap-2 font-normal text-sm">
            <span className="text-muted-foreground">{currentYear} &copy;</span>
            <span className="text-secondary-foreground">{copyrightText}</span>
          </div>
          {nav && (
            <nav className="flex order-1 md:order-2 gap-4 font-normal text-sm text-muted-foreground">
              {nav}
            </nav>
          )}
        </div>
      </Container>
    </footer>
  )
}
