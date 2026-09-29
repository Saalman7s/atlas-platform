/**
 * Extract user-friendly error message from API errors
 */
export function getErrorMessage(err: any, fallback = 'خطایی رخ داد'): string {
  // Network error
  if (!err.response) {
    if (err.code === 'ECONNABORTED') return 'زمان اتصال به سرور به پایان رسید';
    if (err.code === 'ERR_NETWORK') return 'خطای اتصال به اینترنت';
    return fallback;
  }

  const data = err.response?.data || {};
  const status = err.response?.status;

  // FastAPI detail (string or validation errors array)
  if (data.detail) {
    if (typeof data.detail === 'string') return data.detail;
    if (Array.isArray(data.detail)) {
      return data.detail.map((e: any) => e.msg || e.message).join(', ');
    }
  }

  // Generic message field
  if (data.message) return data.message;

  // Status-based fallbacks
  if (status === 401) return 'احراز هویت نامعتبر است';
  if (status === 403) return 'دسترسی مجاز نیست';
  if (status === 404) return 'یافت نشد';
  if (status === 429) return 'تعداد درخواست‌ها بیش از حد';
  if (status >= 500) return 'خطای سرور';

  return err.message || fallback;
}
