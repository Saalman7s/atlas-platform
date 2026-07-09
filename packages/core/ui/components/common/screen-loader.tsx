'use client';

import { toAbsoluteUrl } from '../../lib/helpers';

export interface ScreenLoaderProps {
  src?: string;
}

export function ScreenLoader({ src = '/media/app/mini-logo.svg' }: ScreenLoaderProps = {}) {
  return (
    <div className="flex flex-col items-center gap-2 justify-center fixed inset-0 z-50 transition-opacity duration-700 ease-in-out">
      <img className="h-[30px] max-w-none" src={toAbsoluteUrl(src)} alt="logo" />
      <div className="text-muted-foreground font-medium text-sm">Loading...</div>
    </div>
  );
}
