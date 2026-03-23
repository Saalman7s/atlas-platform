import { Skeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <div className="container-fluid py-6 px-6">
      <div className="flex items-center justify-between mb-6">
        <div><Skeleton className="h-8 w-48 mb-2" /><Skeleton className="h-4 w-64" /></div>
        <Skeleton className="h-10 w-32" />
      </div>
      <div className="card p-5">
        <Skeleton className="h-10 w-full mb-5" />
        <div className="space-y-3">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
      </div>
    </div>
  )
}
