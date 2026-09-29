'use client';

import { useTranslation } from 'react-i18next';
import { generalSettings } from '@/config/general.config';
import { Container } from '@/components/common/container';

export function Footer() {
  const { t } = useTranslation();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer">
      <Container>
        <div className="flex flex-col md:flex-row justify-center md:justify-between items-center gap-3 py-5">
          <div className="flex order-2 md:order-1 gap-2 font-normal text-sm">
            <span className="text-muted-foreground">{currentYear} &copy;</span>
            <a
              href="https://shaback.ir"
              target="_blank"
              className="text-secondary-foreground hover:text-primary"
            >
              {t('footer.company', 'شبک')}
            </a>
          </div>
          <nav className="flex order-1 md:order-2 gap-4 font-normal text-sm text-muted-foreground">
            <a
              href={generalSettings.docsLink || 'https://docs.shaback.ir'}
              target="_blank"
              className="hover:text-primary"
            >
              {t('footer.docs', 'مستندات')}
            </a>
            <a
              href={generalSettings.faqLink || 'https://docs.shaback.ir/faq'}
              target="_blank"
              className="hover:text-primary"
            >
              {t('footer.faq', 'سوالات متداول')}
            </a>
            <a
              href="https://docs.shaback.ir/support"
              target="_blank"
              className="hover:text-primary"
            >
              {t('footer.support', 'پشتیبانی')}
            </a>
            <a
              href={
                generalSettings.licenseLink || 'https://docs.shaback.ir/license'
              }
              target="_blank"
              className="hover:text-primary"
            >
              {t('footer.license', 'مجوز استفاده')}
            </a>
          </nav>
        </div>
      </Container>
    </footer>
  );
}
