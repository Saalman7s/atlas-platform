// Source: apps/etebar/components/layouts/footer/footer.tsx
'use client'

import { Container } from '@atlas/ui'

// چیدمان از Footer هسته‌ی @atlas/ui، اما در موبایل ترتیب برعکس است: نام سامانه بالا،
// اعتبار آتیلیس زیرش (در هسته `order-1` اعتبار را بالا می‌گذارد؛ هسته مشترک است و
// این‌جا دست نمی‌خورد).
export function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="footer">
      <Container>
        <div className="flex flex-col md:flex-row justify-center md:justify-between items-center gap-3 py-5">
          <div className="flex gap-2 font-normal text-sm">
            <span className="text-muted-foreground">{currentYear} &copy;</span>
            <span className="text-secondary-foreground">سامانه مدیریت بارنامه</span>
          </div>
          <nav className="flex gap-4 font-normal text-sm text-muted-foreground">
            <span>
              پیاده‌سازی توسط{' '}
              <a
                href="https://aatilis.ir"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-gradient-to-r from-muted-foreground via-primary to-muted-foreground bg-[length:200%_100%] bg-[position:0%_0] bg-clip-text font-medium text-transparent motion-safe:transition-[background-position] motion-safe:duration-700 hover:bg-[position:100%_0] focus-visible:bg-[position:100%_0]"
              >
                شرکت آتیلیس
              </a>
            </span>
          </nav>
        </div>
      </Container>
    </footer>
  )
}
