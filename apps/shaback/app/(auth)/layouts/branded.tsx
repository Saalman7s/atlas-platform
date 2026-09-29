'use client';
import { Card, CardContent } from '@/components/ui/card';
import { useEitaa } from '@/providers/eitaa-provider';
import { toAbsoluteUrl } from '@/lib/helpers';
import Link from 'next/link';
import { ReactNode, useEffect, useState, CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';

export function BrandedLayout({ 
  children,
  style
}: { children: ReactNode; style?: CSSProperties }) {
  const { t } = useTranslation();
  const [isDark, setIsDark] = useState(false);
  const { isEitaaEnvironment } = useEitaa();

  useEffect(() => {
    // تشخیص dark mode
    const checkDarkMode = () => {
      setIsDark(document.documentElement.classList.contains('dark'));
    };

    checkDarkMode();

    // گوش دادن به تغییرات theme
    const observer = new MutationObserver(checkDarkMode);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    return () => observer.disconnect();
  }, []);

  const bgImage = isDark 
    ? toAbsoluteUrl('/media/images/2600x1600/1-dark.png')
    : toAbsoluteUrl('/media/images/2600x1600/1.png');

  return (
    <div 
      className={`grid grow ${isEitaaEnvironment ? 'grid-cols-1' : 'lg:grid-cols-2'}`}
      style={style}
    >
      {/* بخش فرم */}
      <div 
        className={`flex justify-center items-center p-8 lg:p-10 ${isEitaaEnvironment ? 'order-1' : 'order-2 lg:order-1'}`}
        style={{ paddingTop: 'var(--tg-safe-area-inset-top, 2rem)', paddingBottom: 'var(--tg-safe-area-inset-bottom, 2rem)' }}
      >
        <Card className="w-full max-w-[400px]">
          <CardContent className="p-6">{children}</CardContent>
        </Card>
      </div>

      {/* بخش برندینگ */}
      <div
        className={`lg:rounded-xl lg:border lg:border-border lg:m-5 bg-top xxl:bg-center xl:bg-cover bg-no-repeat relative ${isEitaaEnvironment ? 'hidden' : 'order-1 lg:order-2'}`}
        style={{
          backgroundImage: `url('${bgImage}')`,
          backgroundBlendMode: 'overlay',
          backgroundColor: isDark ? 'rgba(0, 0, 0, 0.4)' : 'rgba(255, 255, 255, 0.4)'
        }}
      >
        <div className="flex flex-col p-8 lg:p-16 gap-4 text-start">
          <div className="inline-flex flex-col gap-3 bg-background/80 backdrop-blur-sm p-5 rounded-xl border border-border/50 self-start">
          <Link href="/" className="self-start">
            <img
              src={toAbsoluteUrl('/media/app/mini-logo.svg')}
              className="h-[28px] max-w-none"
              alt="Shaback"
            />
          </Link>
            <h3 className="text-2xl font-semibold text-mono">
              {t('auth.layout.branded.title')}
            </h3>
            <div className="text-base font-medium text-secondary-foreground">
              {t('auth.layout.branded.description')}
              <br />
              <span className="text-mono font-semibold">
                {t('auth.layout.branded.highlight')}
              </span>
              <br />
              {t('auth.layout.branded.footer')}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
