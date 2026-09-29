import axios from 'axios';
import { toast } from 'sonner';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: false,
});

// Request interceptor - اضافه کردن token به هر request
api.interceptors.request.use(
  (config) => {
    const hasFormData =
      typeof FormData !== 'undefined' && config.data instanceof FormData;

    if (hasFormData) {
      if (config.headers) {
        if (typeof (config.headers as any).delete === 'function') {
          (config.headers as any).delete('Content-Type');
        } else {
          delete (config.headers as any)['Content-Type'];
        }
      }
    } else if (config.headers) {
      if (typeof (config.headers as any).set === 'function') {
        if (!(config.headers as any).has('Content-Type')) {
          (config.headers as any).set('Content-Type', 'application/json');
        }
      } else if (!('Content-Type' in (config.headers as any))) {
        (config.headers as any)['Content-Type'] = 'application/json';
      }
    }

    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('access_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Response interceptor - مدیریت خطاها
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Only redirect to signin if this is NOT a login/auth endpoint
      const isAuthEndpoint = error.config?.url?.includes('/auth/login') ||
                            error.config?.url?.includes('/auth/check-password') ||
                            error.config?.url?.includes('/auth/send-otp') ||
                            error.config?.url?.includes('/auth/verify-otp');

      // یک 401 فقط وقتی «توکن نامعتبر/منقضی است» معنی می‌دهد که واقعاً هدر
      // Authorization روی همین ریکوئست فرستاده شده باشد — وگرنه پاک‌کردن
      // localStorage یک سشن معتبر دیگر (که هنوز رهیدرات نشده) را بی‌جهت نابود می‌کند
      const authHeader =
        typeof error.config?.headers?.get === 'function'
          ? error.config.headers.get('Authorization')
          : error.config?.headers?.Authorization;

      if (typeof window !== 'undefined' && authHeader) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        if (!isAuthEndpoint) {
          window.location.href = '/signin';
        }
      }
    }

    if (error.response?.status === 402) {
      // Subscription expired — show persistent toast with billing link
      const message: string =
        error.response?.data?.detail ||
        'اشتراک شما منقضی شده است. برای ادامه استفاده، بسته خود را تمدید کنید.';
      toast(message, {
        duration: 8000,
        action: {
          label: 'تمدید اشتراک',
          onClick: () => {
            if (typeof window !== 'undefined') {
              window.location.href = '/workspace/billing/plans';
            }
          },
        },
      });
    }

    return Promise.reject(error);
  },
);

export default api;
