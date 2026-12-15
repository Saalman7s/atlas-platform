'use client'

import { useQuery } from '@tanstack/react-query'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent } from '@atlas/ui'
import { ChevronLeft, Loader2, User } from 'lucide-react'

interface U { id: string; username: string; displayName: string | null; avatarUrl: string | null; role: string }

export default function FollowingPage() {
  const params = useParams<{ id: string }>()
  const { data: users = [], isPending: loading, error } = useQuery({
    queryKey: ['following', params.id],
    async queryFn({ signal }): Promise<U[]> {
      const response = await fetch(`/api/users/${params.id}/following`, { signal })
      if (!response.ok) throw new Error('دریافت فهرست انجام نشد.')
      return (await response.json()).users
    },
  })
  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href={`/dashboard/user/${params.id}`} className="text-muted-foreground"><ChevronLeft className="h-5 w-5" /></Link>
        <h1 className="text-xl font-black">دنبال‌شوندگان</h1>
      </div>
      {error ? <p role="alert">{error.message}</p> : loading ? <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div> : (
        <div className="space-y-2">
          {users.length === 0 && <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">کسی یافت نشد.</p></CardContent></Card>}
          {users.map((u) => (
            <Link key={u.id} href={`/dashboard/user/${u.id}`}>
              <Card className="hover:shadow-md">
                <CardContent className="flex items-center gap-3 p-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted overflow-hidden">
                    {u.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={u.avatarUrl} alt={u.username} className="h-full w-full object-cover" />
                    ) : <User className="h-5 w-5 text-muted-foreground" />}
                  </div>
                  <div className="min-w-0 break-all">
                    <p className="font-bold text-sm">{u.displayName || u.username}</p>
                    <p className="text-xs text-muted-foreground">@{u.username}</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
