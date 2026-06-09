// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/components/demo1/light-sidebar/components/channel-stats.tsx
import { Card, CardContent } from '@/components/ui/card'
import { LucideIcon } from 'lucide-react'

interface IStatsItem {
  title: string
  value: string | number
  icon: LucideIcon
  color: string
}

export function StatsGrid({ items }: { items: IStatsItem[] }) {
  return (
    <>
      {items.map((item, index) => (
        <Card key={index}>
          <CardContent className="p-0 flex flex-col justify-between gap-6 h-full">
            <div className="flex items-center justify-center mt-5">
              <div className={`size-12 rounded-xl flex items-center justify-center ${item.color}`}>
                <item.icon className="size-6" />
              </div>
            </div>
            <div className="flex flex-col gap-1 pb-5 px-5">
              <span className="text-3xl font-semibold text-mono text-center">
                {item.value}
              </span>
              <span className="text-sm font-normal text-muted-foreground text-center">
                {item.title}
              </span>
            </div>
          </CardContent>
        </Card>
      ))}
    </>
  )
}
