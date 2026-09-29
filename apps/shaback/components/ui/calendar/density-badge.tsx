import { cn } from "@/lib/utils"

interface DensityBadgeProps {
  count: number
  className?: string
}

/** Small visual-weight indicator for how many posts land on a calendar day. */
export function DensityBadge({ count, className }: DensityBadgeProps) {
  if (count <= 0) return null

  const tier = count >= 6 ? "bold" : count >= 3 ? "medium" : "light"

  if (tier === "bold") {
    return (
      <span
        className={cn(
          "inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-medium text-primary-foreground",
          className
        )}
        title={`${count} پست`}
      >
        {count}
      </span>
    )
  }

  return (
    <span
      className={cn(
        "inline-block size-1.5 rounded-full",
        tier === "medium" ? "bg-primary" : "bg-primary/40",
        className
      )}
      title={`${count} پست`}
    />
  )
}
