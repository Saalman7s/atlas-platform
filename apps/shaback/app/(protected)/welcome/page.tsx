'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { useWorkspaceStore } from '@/store/workspaceStore';
import { OnboardingWizard } from './components/onboarding-wizard';
import { WelcomeMessageDialog } from '@/components/partials/dialogs/welcome-message-dialog';

export default function WelcomePage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { workspaces } = useWorkspaceStore();
  // پیام خوش‌آمدگویی فقط برای کاربری که هنوز آنبوردینگ را کامل نکرده نشان
  // داده می‌شود؛ کاربری که قبلاً رد کرده و بدون workspace به این صفحه برگشته
  // مستقیم ویزارد ساخت محیط کاری را می‌بیند
  const alreadyOnboarded = !!user?.onboarding_completed_at;
  const [showWelcomeDialog, setShowWelcomeDialog] = useState(!alreadyOnboarded);
  const [showOnboarding, setShowOnboarding] = useState(alreadyOnboarded);

  useEffect(() => {
    // If user has workspaces, redirect to dashboard
    if (user && workspaces.length > 0) {
      router.replace('/dashboard');
    }
  }, [user, workspaces, router]);

  const handleWelcomeClose = () => {
    setShowWelcomeDialog(false);
    setShowOnboarding(true);
  };

  return (
    <>
      {showWelcomeDialog && (
        <WelcomeMessageDialog
          open={showWelcomeDialog}
          onOpenChange={handleWelcomeClose}
        />
      )}
      {showOnboarding && <OnboardingWizard />}
    </>
  );
}
