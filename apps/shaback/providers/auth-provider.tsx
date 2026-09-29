'use client';

import { useAuthStore } from '@/store/authStore';
import { useEffect } from 'react';

interface AuthProviderProps {
  children: React.ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const checkAuth = useAuthStore((state) => state.checkAuth);

  useEffect(() => {
    // چک کردن authentication در mount
    checkAuth();
  }, [checkAuth]);

  return <>{children}</>;
}