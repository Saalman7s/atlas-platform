'use client';

import { useTranslation } from 'react-i18next';
import Link from 'next/link';
import { useEitaa } from '@/providers/eitaa-provider';
import { useEitaaHaptic } from '@/hooks/useEitaaHaptic';

/**
 * کامپوننت CTA ساده برای محیط ایتا
 * در محیط ایتا، کاربر از طریق برنامک وارد شده و نیازی به header/footer پیچیده نیست
 */
export function EitaaCTA() {
  const { t } = useTranslation();
  const { isEitaaEnvironment } = useEitaa();
  const { impactOccurred } = useEitaaHaptic();

  if (!isEitaaEnvironment) {
    return null;
  }

  const handleClick = () => {
    impactOccurred('medium');
  };

  return (
    <div
      className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 z-50"
      style={{
        paddingBottom: 'calc(var(--tg-safe-area-inset-bottom, 0px) + 1rem)',
      }}
    >
      <div className="flex gap-3 max-w-md mx-auto">
        <Link
          href="/signin"
          onClick={handleClick}
          className="flex-1 text-center bg-[#e41a1c] hover:bg-[#c01618] text-white font-bold py-3 rounded-xl transition-colors"
        >
          {t('landing.eitaaCta.startFree')}
        </Link>
        <Link
          href="/signin"
          onClick={handleClick}
          className="flex-1 text-center border-2 border-[#e41a1c] text-[#e41a1c] font-bold py-3 rounded-xl hover:bg-[#e41a1c] hover:text-white transition-colors"
        >
          {t('landing.eitaaCta.login')}
        </Link>
      </div>
    </div>
  );
}
