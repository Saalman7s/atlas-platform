// Source: vendor/metronic/metronic-tailwind-react-demos/app/components/layouts/demo8/components/footer.tsx
'use client';

import { Container } from '@/components/common/container';

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer">
      <Container>
        <div className="flex flex-col md:flex-row justify-center md:justify-between items-center gap-3 py-5">
          <div className="flex order-2 md:order-1 gap-2 font-normal text-sm">
            <span className="text-muted-foreground">{currentYear} &copy;</span>
            <span className="text-secondary-foreground">
              AI Print Platform
            </span>
          </div>
          <nav className="flex order-1 md:order-2 gap-4 font-normal text-sm text-muted-foreground">
            <a href="/dashboard" className="hover:text-primary">
              داشبورد
            </a>
            <a href="/dashboard/orders" className="hover:text-primary">
              سفارشات
            </a>
          </nav>
        </div>
      </Container>
    </footer>
  );
}
