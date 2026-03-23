import { Skeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <div className="container-fluid py-6 px-6">
      <Skeleton className="h-8 w-48 mb-2" />
      <Skeleton className="h-4 w-64 mb-6" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
        {Array.from({ length: 4 }).map((_, i) => <div key={i} className="card h-28 animate-pulse bg-muted/30 rounded-xl" />)}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {Array.from({ length: 4 }).map((_, i) => <div key={i} className="card h-64 animate-pulse bg-muted/30 rounded-xl" />)}
      </div>
    </div>
  )
}
