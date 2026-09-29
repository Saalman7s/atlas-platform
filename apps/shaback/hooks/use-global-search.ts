import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/axios';
import { useDebouncedValue } from './use-debounced-value';

export interface SearchPostResult {
  id: string;
  title: string | null;
  snippet: string;
  status: string;
  created_at: string;
}

export interface SearchChannelResult {
  id: string;
  name: string;
  platform: string;
  status: string;
  channel_id: string;
}

export interface SearchMemberResult {
  user_id: string;
  full_name: string | null;
  email: string | null;
  role: string;
}

export interface GlobalSearchResponse {
  posts: SearchPostResult[];
  channels: SearchChannelResult[];
  members: SearchMemberResult[];
}

export function useGlobalSearch(
  workspaceId: string | null,
  query: string,
  enabled: boolean,
) {
  const debouncedQuery = useDebouncedValue(query, 300);
  const trimmed = debouncedQuery.trim();

  const result = useQuery<GlobalSearchResponse>({
    queryKey: ['global-search', workspaceId, trimmed],
    enabled: enabled && trimmed.length >= 2 && !!workspaceId,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    queryFn: async () => {
      const response = await api.get(`/api/v1/workspaces/${workspaceId}/search`, {
        params: { q: trimmed },
      });
      return response.data;
    },
  });

  return { ...result, debouncedQuery: trimmed };
}
