import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/axios';
import { useAuthStore } from '@/store/authStore';
import type { WalletBalance, WalletTopupResponse, WalletTransaction } from '@/types';

export function useWalletBalance(workspaceId?: string | null) {
  const token = useAuthStore((state) => state.token);

  return useQuery({
    queryKey: ['wallet', 'balance', workspaceId],
    queryFn: async () => {
      const { data } = await api.get<WalletBalance>(
        `/api/v1/workspaces/${workspaceId}/wallet/balance`,
      );
      return data;
    },
    enabled: !!token && !!workspaceId,
  });
}

export function useWalletTransactions(workspaceId?: string | null, limit = 50) {
  const token = useAuthStore((state) => state.token);

  return useQuery({
    queryKey: ['wallet', 'transactions', workspaceId, limit],
    queryFn: async () => {
      const { data } = await api.get<WalletTransaction[]>(
        `/api/v1/workspaces/${workspaceId}/wallet/transactions`,
        { params: { limit } },
      );
      return Array.isArray(data) ? data : [];
    },
    enabled: !!token && !!workspaceId,
  });
}

export function useWalletTopup(workspaceId?: string | null) {
  return useMutation({
    mutationFn: async (amount: number) => {
      if (!workspaceId) throw new Error('محیط کاری فعال یافت نشد');
      const { data } = await api.post<WalletTopupResponse>(
        `/api/v1/workspaces/${workspaceId}/wallet/topup`,
        { amount },
      );
      return data;
    },
  });
}
