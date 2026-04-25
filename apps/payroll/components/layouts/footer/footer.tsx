'use client'

import { Container } from '@/components/common/container'

export function Footer() {
  return (
    <footer className="footer">
      <Container>
        <div className="flex justify-center items-center py-5 text-xs text-muted-foreground">
          <span>شرکت صنعت ساختمان پارس هونام (شماره ثبت: ۴۶۴۲۵) &copy; {new Date().getFullYear()}</span>
        </div>
      </Container>
    </footer>
  )
}
