import { Skeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <div className="container-fluid py-6 px-6">
      <Skeleton className="h-8 w-48 mb-2" />
      <Skeleton className="h-4 w-64 mb-6" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
        {Array.from({ length: 4 }).map((_, i) => <div key={i} className="card h-28 animate-pulse bg-muted/30 rounded-xl" />)}
      </div>
      <div className="card p-5">
        <Skeleton className="h-10 w-full mb-5" />
        <div className="space-y-3">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
      </div>
    </div>
  )
}
