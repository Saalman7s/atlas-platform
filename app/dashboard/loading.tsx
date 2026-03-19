import { Container } from '@/components/common/container'
import { Skeleton } from '@/components/ui/skeleton'

export default function DashboardLoading() {
  return (
    <Container>
      <Skeleton className="h-24 w-full mb-6 rounded-xl" />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Skeleton className="h-40 rounded-xl" />
      </div>
    </Container>
  )
}
