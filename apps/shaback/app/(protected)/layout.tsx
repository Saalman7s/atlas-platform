'use client';

export const dynamic = 'force-dynamic';

import { ScreenLoader } from '@/components/common/screen-loader';
import { useEitaaGlobalBackButton, useNavigationStackTracking } from '@/hooks/useEitaaBackButton';
import { useEitaaTheme } from '@/hooks/useEitaaTheme';
import { useAuthStore } from '@/store/authStore';
import { useWorkspaceStore } from '@/store/workspaceStore';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useTheme } from 'next-themes';
import { MainLayout } from '../components/layouts/main/layout';
import { SubscriptionLockedOverlay } from '../components/partials/subscription-locked-overlay';

// مسیرهایی که حتی با اشتراک منقضی هم کامل در دسترس می‌مانند
const SUBSCRIPTION_LOCK_ALLOWED_PREFIXES = ['/workspace/billing'];

// صفحاتی که همیشه باید «ریشه» ناوبری محسوب شوند (دکمه Back بومی ایتا مخفی شود)
// حتی اگر با client-side navigation (نه reload) به آن‌ها رسیده باشیم
// (مثلاً بعد از لاگین، اتمام آنبوردینگ، یا ریدایرکت workspace خالی)
const ROOT_PATHS = ['/dashboard', '/welcome'];

// rgb(r, g, b) → #rrggbb — Eitaa WebApp API (مثل Telegram) رنگ hex می‌خواهد،
// در حالی که getComputedStyle مقدار resolve-شده را به‌صورت rgb() برمی‌گرداند
function rgbToHex(rgb: string): string | null {
  const match = rgb.match(/\d+/g);
  if (!match || match.length < 3) return null;
  return (
    '#' +
    match
      .slice(0, 3)
      .map((n) => Math.min(255, parseInt(n, 10)).toString(16).padStart(2, '0'))
      .join('')
  );
}

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, token, hasCheckedAuth } = useAuthStore();
  const { workspaces, activeWorkspaceId, fetchWorkspaces, isLoaded } = useWorkspaceStore();
  // گارد احراز هویت به hasCheckedAuth واقعی از استور وابسته است، نه یک تایمر
  // ثابت — روی هیدریشن کند (موبایل ضعیف/شبکه کند/لود سرد بعد از ریلود کامل
  // signup→dashboard) یک تایمر ثابت ممکن است قبل از اتمام واقعیِ checkAuth
  // منقضی شود و کاربر تازه لاگین‌کرده را به اشتباه به /signin بفرستد
  const isChecking = !hasCheckedAuth;

  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId);
  const isSubscriptionExpired = activeWorkspace?.subscription_status === 'expired';
  const isPathLockExempt = SUBSCRIPTION_LOCK_ALLOWED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  // Eitaa integration
  const { isAvailable: isEitaaThemeAvailable, setHeaderColor, setBackgroundColor } = useEitaaTheme();
  const { resolvedTheme } = useTheme();
  useEitaaGlobalBackButton(); // مدیریت هوشمند back button بر اساس navigation store
  useNavigationStackTracking(ROOT_PATHS); // ثبت عمق ناوبری برای back button بومی

  // هماهنگ‌سازی رنگ نوار بالای بومی ایتا با پس‌زمینه واقعی اپ (روشن/تاریک)
  // تا رنگ کروم بومی با هدر داخل اپ یکسان باشد، نه رنگ پیش‌فرض ایتا
  useEffect(() => {
    if (!isEitaaThemeAvailable || typeof window === 'undefined') return;

    const id = requestAnimationFrame(() => {
      const hex = rgbToHex(getComputedStyle(document.body).backgroundColor);
      if (!hex) return;
      setHeaderColor(hex);
      setBackgroundColor(hex);
    });

    return () => cancelAnimationFrame(id);
  }, [isEitaaThemeAvailable, resolvedTheme, setHeaderColor, setBackgroundColor]);

  useEffect(() => {
    if (!isChecking && !token && !user) {
      router.push('/signin');
    }
  }, [isChecking, token, user, router]);

  // Fetch workspaces when user is authenticated
  useEffect(() => {
    if (user && token && !isLoaded) {
      fetchWorkspaces();
    }
  }, [user, token, isLoaded, fetchWorkspaces]);

  // Redirect to welcome if user has no workspaces
  useEffect(() => {
    if (!isChecking && user && token && isLoaded) {
      const currentPath = window.location.pathname;
      
      
      // Don't redirect if already on welcome page
      if (currentPath === '/welcome') return;

      // Redirect to welcome only if user has no workspaces AND hasn't
      // completed/skipped onboarding yet — otherwise a user who skipped
      // onboarding without creating a workspace gets bounced back forever
      if (workspaces.length === 0 && !user.onboarding_completed_at) {
        router.replace('/welcome');
      }
    }
  }, [isChecking, user, token, isLoaded, workspaces, router]);

  if (isChecking || (!user && !token)) {
    return <ScreenLoader />;
  }

  // Show loader while checking workspaces (except on welcome page)
  if (user && token && !isLoaded && typeof window !== 'undefined' && window.location.pathname !== '/welcome') {
    return <ScreenLoader />;
  }

  return (
    <MainLayout>
      {isSubscriptionExpired && !isPathLockExempt ? (
        <SubscriptionLockedOverlay>{children}</SubscriptionLockedOverlay>
      ) : (
        children
      )}
    </MainLayout>
  );
}
