'use client'

import { Container } from '@/components/common/container'

export function Footer() {
  return (
    <footer className="footer">
      <Container>
        <div className="flex justify-center items-center py-5 text-sm text-muted-foreground">
          <span>سامانه فیش حقوقی &copy; {new Date().getFullYear()}</span>
        </div>
      </Container>
    </footer>
  )
}
