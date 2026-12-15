import { useSession } from 'next-auth/react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useReauthRequest } from '@/app/reauth-provider'
import { readActivityJson } from './client'

export function usePersonalList<T>(resource: string, search = '') {
  const { data: session } = useSession()
  const userId = session?.user?.id
  const send = useReauthRequest()
  const cache = useQueryClient()
  const query = useQuery({
    queryKey: [resource, userId, search], enabled: Boolean(userId), gcTime: 0, retry: false,
    queryFn: ({ signal }) => fetch('/api/' + resource + search, { signal, cache: 'no-store' }).then(readActivityJson<T>),
  })
  const change = useMutation({
    mutationFn: (body: object) => send('/api/' + resource, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body) }).then(readActivityJson),
    onSuccess: async () => {
      await Promise.all([cache.invalidateQueries({ queryKey: [resource, userId] }),
        cache.invalidateQueries({ queryKey: ['private-profile-growth', userId] })])
    },
  })
  return { query, change }
}
