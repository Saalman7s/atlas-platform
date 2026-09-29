'use client';

import { useEffect } from 'react';
import { setupGlobalErrorHandler } from '@/lib/global-error-handler';

/**
 * Global Error Initializer Component
 * 
 * Initializes global error handlers on mount.
 * Must be placed inside a client component to access window object.
 */
export function GlobalErrorInitializer() {
  useEffect(() => {
    setupGlobalErrorHandler();
  }, []);

  return null;
}
