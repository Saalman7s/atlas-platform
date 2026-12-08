'use client'

import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent } from '@atlas/ui'
import { Users, ChevronLeft } from 'lucide-react'

interface GroupMember {
  id: string
  name: string
  phone: string
  admitted: boolean
}

const groups: Record<string, { name: string; members: GroupMember[] }> = {
  '1': {
    name: 'گروه ۱',
    members: [
      { id: '1', name: 'علی رضایی', phone: '09121234567', admitted: true },
      { id: '2', name: 'فاطمه محمدی', phone: '09129876543', admitted: true },
    ],
  },
  '2': {
    name: 'گروه ۲',
    members: [
      { id: '3', name: 'حسین کریمی', phone: '09121112233', admitted: false },
      { id: '4', name: 'مریم احمدی', phone: '09124445566', admitted: false },
    ],
  },
}

export default function GuestGroupPage() {
  const params = useParams<{ id: string }>()
  const group = groups[params.id || ''] || { name: `گروه ${params.id}`, members: [] }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban/guests" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">{group.name}</h1>
      </div>

      <div className="space-y-2">
        {group.members.map((m) => (
          <Card key={m.id}>
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-cyan-500/10 text-cyan-500 text-sm font-bold">
                {m.name.charAt(0)}
              </div>
              <div className="flex-1">
                <p className="font-bold">{m.name}</p>
                <p className="text-xs text-muted-foreground">{m.phone}</p>
              </div>
              <span
                className={`text-xs font-bold px-2 py-1 rounded-full ${m.admitted ? 'bg-emerald-500/10 text-emerald-500' : 'bg-muted text-muted-foreground'}`}
              >
                {m.admitted ? 'پذیرفته شد' : 'در انتظار'}
              </span>
            </CardContent>
          </Card>
        ))}
        {group.members.length === 0 && (
          <Card>
            <CardContent className="p-4 text-center text-sm text-muted-foreground">
              عضوی در این گروه نیست.
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
