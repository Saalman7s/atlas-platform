// Source: apps/etebar/app/dashboard/expenses/_components/expenses-stats.tsx
'use client'

import Link from 'next/link'
import { Users, IdCard, DoorOpen, UserCheck, Archive, Car, ClipboardList, Home, LogOut, Gauge } from 'lucide-react'
import { useDashboardStats } from '@/hooks/use-dashboard'
import { Card, CardContent } from '@atlas/ui'

interface StatCardProps {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
  sub?: string
  color: string
  subHref?: string
}

function StatCard({ icon: Icon, label, value, sub, color, subHref }: StatCardProps) {
  return (
    <Card>
      <CardContent className="p-5 flex flex-col gap-3.5">
        <div className="flex items-center justify-between">
          <div className={`size-10 rounded-xl flex items-center justify-center ${color}`}>
            <Icon className="size-5" />
          </div>
        </div>
        <div className="mt-auto">
          <p className="text-sm text-muted-foreground mb-1">{label}</p>
          <p className="text-2xl font-semibold text-mono">{value}</p>
          {sub && (
            subHref ? (
              <Link href={subHref} className="text-xs text-primary hover:underline mt-0.5 block">
                {sub}
              </Link>
            ) : (
              <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>
            )
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function formatCapacity(used: number, capacity: number | null) {
  return capacity == null ? `${used} نفر` : `${used} از ${capacity}`
}

export function DashboardStats({ enableDeposits }: { enableDeposits: boolean }) {
  const { data, isLoading } = useDashboardStats()
  const stats = data?.data
  const capacity = stats?.capacity as
    | { male: { used: number; capacity: number | null; isFull: boolean }; female: { used: number; capacity: number | null; isFull: boolean } }
    | undefined
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-4 lg:gap-5 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="h-28 animate-pulse bg-muted/30" />
        ))}
      </div>
    )
  }

  return (
    <>
    <div className="grid grid-cols-2 gap-4 lg:gap-5 lg:grid-cols-4">
      <StatCard
        icon={Users}
        label="تعداد گروه‌ها"
        value={String(stats?.groupCount ?? 0)}
        sub={`${stats?.personCount ?? 0} نفر`}
        color="text-primary bg-primary/10"
      />
      <StatCard
        icon={UserCheck}
        label="افراد به تفکیک"
        value={`${stats?.maleCount ?? 0} آقا / ${stats?.femaleCount ?? 0} خانم`}
        sub={`${stats?.over10Count ?? 0} بالای ۱۰ سال / ${stats?.under10Count ?? 0} زیر ۱۰ سال`}
        color="text-violet-600 bg-violet-500/10"
      />
      {capacity && (
        <StatCard
          icon={Gauge}
          label="ظرفیت مکان"
          value={`آقایان: ${formatCapacity(capacity.male.used, capacity.male.capacity)}`}
          sub={`خانم‌ها: ${formatCapacity(capacity.female.used, capacity.female.capacity)}`}
          color={
            capacity.male.isFull || capacity.female.isFull
              ? 'text-destructive bg-destructive/10'
              : 'text-teal-600 bg-teal-500/10'
          }
        />
      )}
      <StatCard
        icon={UserCheck}
        label="پذیرش‌شده‌ها به تفکیک"
        value={`${stats?.admittedMaleCount ?? 0} آقا / ${stats?.admittedFemaleCount ?? 0} خانم`}
        sub={`${stats?.admittedOver10Count ?? 0} بالای ۱۰ سال / ${stats?.admittedUnder10Count ?? 0} زیر ۱۰ سال`}
        color="text-indigo-600 bg-indigo-500/10"
      />
      <StatCard
        icon={IdCard}
        label="کارت صادرشده"
        value={String(stats?.cardCount ?? 0)}
        color="text-yellow-600 bg-yellow-500/10"
      />
      <StatCard
        icon={ClipboardList}
        label="میهمانان بر اساس وضعیت"
        value={`${stats?.registeredCount ?? 0} ثبت‌نام / ${stats?.admittedCount ?? 0} پذیرش`}
        sub={`${stats?.exitedCount ?? 0} خارج‌شده / ${stats?.noShowCount ?? 0} انصراف`}
        color="text-rose-600 bg-rose-500/10"
      />
      <StatCard
        icon={DoorOpen}
        label="ورود امروز / کل"
        value={`${stats?.entriesToday ?? 0} / ${stats?.entriesTotal ?? 0}`}
        sub={`${stats?.personsWithEntryCount ?? 0} نفر حداقل یک ورود`}
        color="text-green-600 bg-green-500/10"
      />
      <StatCard
        icon={Home}
        label="حاضر در محل اسکان"
        value={String(stats?.insideCount ?? 0)}
        sub={`${stats?.notEnteredCount ?? 0} نفر هنوز وارد نشده`}
        color="text-emerald-600 bg-emerald-500/10"
        subHref={stats?.notEnteredCount ? '/dashboard/roshdaneh/mizban/guests?presenceStatus=NOT_ENTERED' : undefined}
      />
      <StatCard
        icon={LogOut}
        label="خروج موقت"
        value={String(stats?.tempOutCount ?? 0)}
        color="text-amber-600 bg-amber-500/10"
      />
      {enableDeposits && (
        <StatCard
          icon={Archive}
          label="امانات نگهداری‌شده"
          value={String(stats?.depositStoredCount ?? 0)}
          color="text-orange-600 bg-orange-500/10"
        />
      )}
      <StatCard
        icon={Car}
        label="وسایل نقلیه"
        value={`${stats?.carCount ?? 0} خودرو / ${stats?.motorcycleCount ?? 0} موتور`}
        color="text-sky-600 bg-sky-500/10"
      />
    </div>
    </>
  )
}
