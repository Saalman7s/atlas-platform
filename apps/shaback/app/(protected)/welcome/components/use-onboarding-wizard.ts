'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/axios';
import { useAuthStore } from '@/store/authStore';

export function useOnboardingWizard() {
  const router = useRouter();
  const { user, clearNewUser } = useAuthStore();
  const [step, setStep] = useState(1);
  const [dir, setDir] = useState(1);
  const [workspaceId, setWorkspaceId] = useState('');
  const [workspaceName, setWorkspaceName] = useState('');
  const [dismissed, setDismissed] = useState(false);

  const userName =
    user?.first_name || user?.full_name?.split(' ')[0] || '';

  const goTo = useCallback(
    (next: number) => {
      setDir(next > step ? 1 : -1);
      setStep(next);
    },
    [step],
  );

  const markOnboardingComplete = async () => {
    try {
      const { data } = await api.post('/api/v1/account/onboarding-complete');
      localStorage.setItem('user', JSON.stringify(data));
      useAuthStore.setState({ user: data });
    } catch {
      // اگر ذخیره در سرور شکست بخورد هم local state آپدیت شود تا کاربر
      // دوباره به لوپ ویزارد آنبوردینگ برنگردد؛ سرور در ورود بعدی sync می‌شود
      const current = useAuthStore.getState().user;
      if (current) {
        const updated = { ...current, onboarding_completed_at: new Date().toISOString() };
        localStorage.setItem('user', JSON.stringify(updated));
        useAuthStore.setState({ user: updated });
      }
    }
  };

  const handleSkipAll = async () => {
    setDismissed(true);
    clearNewUser();
    await markOnboardingComplete();
    router.push('/dashboard');
  };

  const handleFinish = async () => {
    setDismissed(true);
    clearNewUser();
    await markOnboardingComplete();
    router.push('/dashboard');
  };

  return {
    step,
    dir,
    workspaceId,
    setWorkspaceId,
    workspaceName,
    setWorkspaceName,
    dismissed,
    setDismissed,
    userName,
    goTo,
    handleSkipAll,
    handleFinish,
  };
}
