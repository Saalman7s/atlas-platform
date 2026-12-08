'use client'

import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { kClubs } from '@/lib/roshdaneh-catalog'

export default function ClubDetailPage() {
  const params = useParams<{ id: string }>()
  const club = kClubs.find((c) => c.id === params.id)

  if (!club) {
    return (
      <div className="p-6" dir="rtl">
        <p>باشگاه یافت نشد.</p>
        <Link href="/dashboard/roshdaneh/clubs" className="text-primary">
          بازگشت
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/clubs" className="text-muted-foreground">
          ←
        </Link>
        <h1 className="text-xl font-black">{club.name}</h1>
      </div>
      <Card>
        <CardContent className="p-4 space-y-2">
          <p className="text-sm text-muted-foreground leading-7">{club.about}</p>
          <p className="text-xs text-muted-foreground">{club.city}</p>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-4">
          <h2 className="font-bold mb-2">پست‌های باشگاه</h2>
          <p className="text-sm text-muted-foreground">پستی ثبت نشده است.</p>
        </CardContent>
      </Card>
      <Button asChild variant="secondary" className="w-full">
        <Link href={`/dashboard/roshdaneh/clubs/${club.id}/units/u1`}>
          واحدهای باشگاه
        </Link>
      </Button>
    </div>
  )
}