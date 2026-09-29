'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useState, ReactNode } from 'react';
import { NavigationLoadingContext } from '@/hooks/use-navigation-loading';

export function NavigationLoadingProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isLoading, setIsLoading] = useState(false);
  const [timeoutId, setTimeoutId] = useState<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // وقتی pathname یا searchParams تغییر می‌کند، لودینگ را خاموش می‌کنیم
    // (یعنی صفحه جدید لود شده)
    if (isLoading) {
      setIsLoading(false);
      if (timeoutId) {
        clearTimeout(timeoutId);
        setTimeoutId(null);
      }
    }
  }, [pathname, searchParams]);

  useEffect(() => {
    // تمیزکاری timeout در unmount
    return () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [timeoutId]);

  // تابع برای شروع لودینگ (از خارج فراخوانی می‌شود)
  const startLoading = () => {
    setIsLoading(true);
    
    // تایم‌اوت ایمنی: اگر بعد از 10 ثانیه هنوز لود نشد، لودینگ را خاموش کن
    const timeout = setTimeout(() => {
      setIsLoading(false);
      setTimeoutId(null);
    }, 10000);
    
    setTimeoutId(timeout);
  };

  return (
    <NavigationLoadingContext.Provider value={{ isLoading, startLoading }}>
      {children}
      
      {/* نمایش لودینگ در ناحیه محتوا (نه روی کل صفحه) */}
      {isLoading && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background/80 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-2">
            <img
              className="h-[110px] max-w-none"
              src="/media/app/mini-logo.svg"
              alt="logo"
            />
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary border-red-600"></div>
          </div>
        </div>
      )}
    </NavigationLoadingContext.Provider>
  );
}
