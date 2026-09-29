'use client';

import { XCircle } from 'lucide-react';

export function ConnectErrorBox({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
      <XCircle className="size-4 mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
