'use client'

import { Container } from '@/components/common/container'

export function Footer() {
  return (
    <footer className="footer">
      <Container>
        <div className="flex flex-col md:flex-row justify-center md:justify-between items-center gap-3 py-4">
          <div className="text-sm text-muted-foreground">
            سامانه مدیریت اعتبارات © ۱۴۰۴
          </div>
          <div className="text-xs text-muted-foreground/60">
            نسخه ۱.۰.۰
          </div>
        </div>
      </Container>
    </footer>
  )
}
