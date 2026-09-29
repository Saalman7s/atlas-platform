import { api } from '@/lib/axios';
import { clearSessionCookie, setSessionCookie } from '@/lib/session-cookie';
import { useWorkspaceStore } from '@/store/workspaceStore';
import type {
  LoginResponse,
  PasswordLoginRequest,
  SendOTPRequest,
  User,
  VerifyOTPRequest,
} from '@/types';
import { create } from 'zustand';

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;
  avatarVersion: number;
  isNewUser: boolean;
  // true فقط بعد از این‌که checkAuth واقعاً localStorage را خوانده — برای
  // گارد صفحات محافظت‌شده به‌جای یک تایمر ثابت که ممکن است روی هیدریشن کند
  // (موبایل ضعیف، شبکه کند، لود سرد) قبل از تمام‌شدن checkAuth منقضی شود
  hasCheckedAuth: boolean;

  // Actions
  checkPassword: (phone: string) => Promise<boolean>;
  sendOTP: (phone: string, channel?: 'sms' | 'bale') => Promise<void>;
  verifyOTP: (phone: string, otp: string, channel?: 'sms' | 'bale') => Promise<void>;
  loginWithPassword: (phone: string, password: string) => Promise<void>;
  startGapOAuth: () => Promise<string>;
  completeGapOAuth: (exchangeCode: string) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => void;
  clearError: () => void;
  bumpAvatarVersion: () => void;
  clearNewUser: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isLoading: false,
  error: null,
  avatarVersion: 1,
  isNewUser: false,
  hasCheckedAuth: false,

  checkPassword: async (phone: string) => {
    try {
      const { data } = await api.post<{ has_password: boolean; phone: string }>(
        '/api/v1/auth/check-password',
        { phone }
      );
      return data.has_password;
    } catch (error: any) {
      return false;
    }
  },

  sendOTP: async (phone: string, channel: 'sms' | 'bale' = 'sms') => {
    set({ isLoading: true, error: null });
    try {
      const payload: SendOTPRequest = { phone, channel };
      await api.post('/api/v1/auth/send-otp', payload);
      set({ isLoading: false });
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'خطا در ارسال کد تایید';
      set({ isLoading: false, error: errorMessage });
      throw error;
    }
  },

  verifyOTP: async (phone: string, otp: string, channel: 'sms' | 'bale' = 'sms') => {
    set({ isLoading: true, error: null });
    try {
      const payload: VerifyOTPRequest = { phone, otp, channel };
      const { data } = await api.post<LoginResponse>('/api/v1/auth/verify-otp', payload);
      
      localStorage.setItem('access_token', data.access_token);
      localStorage.setItem('user', JSON.stringify(data.user));
      await setSessionCookie(data.access_token);

      set({
        token: data.access_token,
        user: data.user,
        isLoading: false,
        error: null,
        isNewUser: data.is_new_user ?? false,
      });
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'کد تایید نامعتبر است';
      set({ isLoading: false, error: errorMessage });
      throw error;
    }
  },

  loginWithPassword: async (phone: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      const payload: PasswordLoginRequest = { phone, password };
      const { data } = await api.post<LoginResponse>('/api/v1/auth/login-password', payload);
      localStorage.setItem('access_token', data.access_token);
      localStorage.setItem('user', JSON.stringify(data.user));
      await setSessionCookie(data.access_token);
      set({
        token: data.access_token,
        user: data.user,
        isLoading: false,
        error: null,
        isNewUser: false,
      });
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'خطا در ورود با رمز عبور';
      set({ isLoading: false, error: errorMessage });
      throw error;
    }
  },

  startGapOAuth: async () => {
    const { data } = await api.get<{ message: string }>('/api/v1/auth/oauth/gap/start');
    return data.message;
  },

  completeGapOAuth: async (exchangeCode: string) => {
    set({ isLoading: true, error: null });
    try {
      const { data } = await api.get<LoginResponse>(
        `/api/v1/auth/oauth/gap/exchange?code=${encodeURIComponent(exchangeCode)}`,
      );
      localStorage.setItem('access_token', data.access_token);
      localStorage.setItem('user', JSON.stringify(data.user));
      await setSessionCookie(data.access_token);
      set({
        token: data.access_token,
        user: data.user,
        isLoading: false,
        error: null,
      });
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'تکمیل ورود با GAP ناموفق بود';
      set({ isLoading: false, error: errorMessage });
      throw error;
    }
  },

  logout: async () => {
    try {
      await api.post('/api/v1/auth/logout');
    } catch (error) {
      // حتی اگر درخواست خروج به سرور خطا داد، کلاینت باید خارج شود
    }
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    localStorage.removeItem('active_workspace_id');
    await clearSessionCookie();
    useWorkspaceStore.getState().reset();
    set({ user: null, token: null, error: null });
  },

  checkAuth: () => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('access_token');
      const userStr = localStorage.getItem('user');

      if (token && userStr) {
        try {
          const user = JSON.parse(userStr);
          set({ token, user, hasCheckedAuth: true });
          return;
        } catch (error) {
          // Invalid JSON in localStorage
          localStorage.removeItem('access_token');
          localStorage.removeItem('user');
        }
      }
    }
    set({ hasCheckedAuth: true });
  },

  clearError: () => {
    set({ error: null });
  },

  bumpAvatarVersion: () => {
    set((s) => ({ avatarVersion: s.avatarVersion + 1 }));
  },

  clearNewUser: () => {
    set({ isNewUser: false });
  },
}));
