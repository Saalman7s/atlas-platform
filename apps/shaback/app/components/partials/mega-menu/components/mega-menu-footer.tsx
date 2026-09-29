'use client';

import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';

const MegaMenuFooter = () => {
  const { t } = useTranslation();

  return (
    <div className="flex flex-wrap items-center lg:justify-between rounded-xl lg:rounded-t-none border border-border lg:border-0 lg:border-t lg:border-t-border px-4 py-4 lg:px-7.5 lg:py-5 gap-2.5 bg-muted/50">
      <div className="flex flex-col gap-1.5">
        <div className="text-base font-semibold text-mono leading-none">
          {t('mega_footer.title', 'آماده شروع کار هستید؟')}
        </div>
        <div className="text-sm fomt-medium text-secondary-foreground">
          {t(
            'mega_footer.description',
            'مستندات شبک را مطالعه کنید و از امکانات آن بهره‌مند شوید',
          )}
        </div>
      </div>
      <Button variant="mono" asChild>
        <a
          href="https://docs.shaback.ir"
          target="_blank"
          rel="noopener noreferrer"
        >
          {t('mega_footer.button', 'مشاهده مستندات')}
        </a>
      </Button>
    </div>
  );
};

export { MegaMenuFooter };
