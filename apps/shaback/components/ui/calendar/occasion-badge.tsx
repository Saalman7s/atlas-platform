import { cn } from "@/lib/utils"

export interface DayOccasion {
  title: string
  category: "national" | "religious" | "commercial" | "custom"
}

const CATEGORY_COLOR: Record<DayOccasion["category"], string> = {
  national: "bg-emerald-500",
  religious: "bg-violet-500",
  commercial: "bg-amber-500",
  custom: "bg-sky-500",
}

interface OccasionBadgeProps {
  occasions: DayOccasion[]
  className?: string
}

export function OccasionBadge({ occasions, className }: OccasionBadgeProps) {
  if (occasions.length === 0) return null

  const title = occasions.map((o) => o.title).join(" · ")

  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} title={title}>
      {occasions.slice(0, 3).map((occasion, index) => (
        <span
          key={`${occasion.title}-${index}`}
          className={cn("size-1.5 rounded-full", CATEGORY_COLOR[occasion.category])}
        />
      ))}
    </span>
  )
}
