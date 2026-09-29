'use client';

import { useEffect, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useEitaa } from '@/providers/eitaa-provider';
import { useNavigationStore } from '@/store/navigationStore';

interface UseEitaaBackButtonOptions {
  onBack?: () => void;
  forceHide?: boolean;
}

/**
 * مدیریت دکمه بازگشت بومی ایتا در صفحات مختلف
 * برای کنترل دستی در یک صفحه خاص
 */
export function useEitaaBackButton(options: UseEitaaBackButtonOptions = {}) {
  const { onBack, forceHide = false } = options;
  const { webApp, isEitaaEnvironment } = useEitaa();
  const router = useRouter();

  const handleBackClick = useCallback(() => {
    if (onBack) {
      onBack();
      return;
    }
    router.back();
  }, [onBack, router]);

  useEffect(() => {
    if (!isEitaaEnvironment || !webApp?.BackButton) {
      return;
    }

    const backButton = webApp.BackButton;

    if (forceHide) {
      backButton.hide();
      return;
    }

    backButton.show();
    backButton.onClick(handleBackClick);

    return () => {
      backButton.offClick(handleBackClick);
    };
  }, [isEitaaEnvironment, webApp, forceHide, handleBackClick]);

  return {
    isAvailable: isEitaaEnvironment && !!webApp?.BackButton,
  };
}

/**
 * مدیریت global دکمه بازگشت — برای استفاده در protected layout
 *
 * منطق:
 * - عمق stack ناوبری SPA (نه window.history.length، که همیشه بعد از اولین
 *   navigation در Next.js بزرگ‌تر از ۱ است و برای تشخیص صفحه ریشه قابل اتکا نیست)
 * - stack.length > 1 → دکمه نشون بده → pop + router.back()
 * - stack.length <= 1 (صفحه ریشه) → دکمه مخفی → ایتا خودش ضربدر نشون می‌دهد → webApp.close()
 *
 * effect به stackLength وابسته است تا با هر تغییر ناوبری SPA (نه فقط popstate
 * مرورگر) دوباره اجرا شود و وضعیت دکمه را به‌روز کند.
 */
export function useEitaaGlobalBackButton() {
  const { webApp, isEitaaEnvironment } = useEitaa();
  const router = useRouter();
  const stackLength = useNavigationStore((s) => s.stack.length);
  const pop = useNavigationStore((s) => s.pop);

  useEffect(() => {
    if (!isEitaaEnvironment || !webApp?.BackButton) return;

    const backButton = webApp.BackButton;

    if (stackLength > 1) {
      backButton.show();
    } else {
      backButton.hide();
    }

    const handleBack = () => {
      if (useNavigationStore.getState().stack.length > 1) {
        pop();
        router.back();
      } else {
        webApp.close();
      }
    };

    backButton.onClick(handleBack);

    return () => {
      backButton.offClick(handleBack);
      backButton.hide();
    };
  }, [isEitaaEnvironment, webApp, stackLength, router, pop]);
}

/**
 * ثبت عمق ناوبری SPA در navigationStore برای هر layout ای که از
 * useEitaaGlobalBackButton استفاده می‌کند — بدون این، آن hook هیچ عمقی
 * برای تشخیص نمایش/مخفی‌بودن دکمه Back نمی‌بیند و همیشه مخفی می‌ماند.
 *
 * rootPaths: مسیرهایی که همیشه باید ریشه محسوب شوند (reset نه push) —
 * مثلاً /dashboard و /welcome برای بخش protected، یا /signin برای auth.
 */
export function useNavigationStackTracking(rootPaths: string[] = []) {
  const pathname = usePathname();
  const resetStack = useNavigationStore((s) => s.reset);
  const pushStack = useNavigationStore((s) => s.push);

  useEffect(() => {
    if (!pathname) return;

    const { stack } = useNavigationStore.getState();
    const top = stack[stack.length - 1];

    if (rootPaths.includes(pathname) || stack.length === 0) {
      if (top !== pathname) resetStack(pathname);
    } else if (top !== pathname) {
      pushStack(pathname);
    }
  }, [pathname, resetStack, pushStack, rootPaths]);
}

