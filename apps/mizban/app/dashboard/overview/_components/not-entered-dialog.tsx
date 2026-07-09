'use client'

import Link from 'next/link'
import { usePersonsList } from '@/hooks/use-dashboard'
import { genderLabels, ageGroupLabels } from '@/lib/constants/person'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { UserAvatar } from '@/components/ui/user-avatar'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'

interface NotEnteredPerson {
  id: string
  firstName: string
  lastName: string
  gender: string
  ageGroup: string
  photoUrl: string | null
  group: { id: string; code: number }
  card: { number: number } | null
}

export function NotEnteredDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { data, isLoading } = usePersonsList({
    page: 1,
    pageSize: 50,
    search: '',
    status: 'ADMITTED',
    presenceStatus: 'NOT_ENTERED',
  })

  const items: NotEnteredPerson[] = data?.data?.items ?? []
  const total = data?.data?.total ?? 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>افراد پذیرش‌شده‌ی بدون ورود ثبت‌شده</DialogTitle>
          <DialogDescription>
            این افراد پذیرش شده‌اند اما هنوز ورودشان از دروازه ثبت نشده است.
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-96">
          <div className="flex flex-col gap-2">
            {isLoading ? (
              Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)
            ) : items.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">فردی یافت نشد</p>
            ) : (
              items.map((person) => (
                <Link
                  key={person.id}
                  href={`/dashboard/guests/groups/${person.group.id}`}
                  onClick={() => onOpenChange(false)}
                  className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <UserAvatar
                    name={`${person.firstName} ${person.lastName}`}
                    image={person.photoUrl ? `/api/reception/persons/${person.id}/photo` : undefined}
                    size="sm"
                  />
                  <div className="flex flex-col grow min-w-0">
                    <span className="text-sm font-medium truncate">{person.firstName} {person.lastName}</span>
                    <span className="text-xs text-muted-foreground">
                      گروه #{person.group.code} · {genderLabels[person.gender]} · {ageGroupLabels[person.ageGroup]}
                    </span>
                  </div>
                  {person.card && <Badge variant="primary">کارت #{person.card.number}</Badge>}
                </Link>
              ))
            )}
          </div>
        </ScrollArea>
        {total > items.length && (
          <p className="text-xs text-muted-foreground text-center">و {total - items.length} نفر دیگر...</p>
        )}
      </DialogContent>
    </Dialog>
  )
}
