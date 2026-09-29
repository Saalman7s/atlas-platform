'use client';
import { ReactNode } from 'react';
import { useEitaa } from '@/providers/eitaa-provider';

export default function EitaaLayout({ children }: { children: ReactNode }) {
  const { isEitaaEnvironment, isReady } = useEitaa();

  return (
    <div className="flex justify-center items-center min-h-screen p-6">
      <div className="w-full max-w-md" data-eitaa-env={isEitaaEnvironment} data-eitaa-ready={isReady}>
        {children}
      </div>
    </div>
  );
}
