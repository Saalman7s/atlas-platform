import { api } from '@/lib/axios';
import { create } from 'zustand';
import { useAuthStore } from '@/store/authStore';

interface AccessState {
  permissions: string[];
  isAdmin: boolean;
  isLoading: boolean;
  error: string | null;
  fetchAccess: () => Promise<void>;
}

export const useAccessStore = create<AccessState>((set) => ({
  permissions: [],
  isAdmin: false,
  isLoading: false,
  error: null,

  fetchAccess: async () => {
    set({ isLoading: true, error: null });
    try {
      const { data } = await api.get<{ permissions: string[]; is_admin: boolean }>(
        '/api/v1/users/me/access',
      );
      const isAdmin = data.is_admin ?? false;
      set({ permissions: data.permissions || [], isAdmin, isLoading: false });
      // sync is_admin back to authStore/localStorage if stale
      const user = useAuthStore.getState().user;
      if (user && user.is_admin !== isAdmin) {
        const updatedUser = { ...user, is_admin: isAdmin };
        localStorage.setItem('user', JSON.stringify(updatedUser));
        useAuthStore.setState({ user: updatedUser });
      }
    } catch (err: any) {
      const message = err?.response?.data?.detail || 'خطا در دریافت دسترسی‌ها';
      set({ error: message, isLoading: false });
    }
  },
}));
