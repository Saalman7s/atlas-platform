import { api } from './axios';

/**
 * Global Error Handler
 * 
 * Sets up global event listeners to catch and report unhandled errors
 * and promise rejections to the backend.
 */

interface ErrorReport {
  message: string;
  stack?: string;
  url: string;
  user_agent: string;
  level: 'error' | 'warning';
}

let isInitialized = false;

/**
 * Send error report to backend
 */
async function sendErrorReport(report: ErrorReport): Promise<void> {
  try {
    await api.post('/api/v1/monitoring/frontend-errors', report);
  } catch (err) {
    // Silently fail - don't create error loops
    if (process.env.NODE_ENV === 'development') {
      console.error('Failed to send error report:', err);
    }
  }
}

/**
 * Setup global error handlers
 * 
 * Call this once in your root layout or app initialization.
 */
export function setupGlobalErrorHandler(): void {
  if (isInitialized) {
    return;
  }

  if (typeof window === 'undefined') {
    return; // Skip on server-side
  }

  // Handle unhandled errors
  window.addEventListener('error', (event) => {
    const report: ErrorReport = {
      message: event.message,
      stack: event.error?.stack,
      url: window.location.href,
      user_agent: navigator.userAgent,
      level: 'error'
    };

    sendErrorReport(report);

    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.error('Unhandled error:', event.error);
    }
  });

  // Handle unhandled promise rejections
  window.addEventListener('unhandledrejection', (event) => {
    const error = event.reason;
    const report: ErrorReport = {
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      url: window.location.href,
      user_agent: navigator.userAgent,
      level: 'error'
    };

    sendErrorReport(report);

    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.error('Unhandled promise rejection:', error);
    }
  });

  isInitialized = true;
}
