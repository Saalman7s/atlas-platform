import { Card, Container, Skeleton } from '@atlas/ui'

export default function DashboardLoading() {
  return (
    <Container>
      <div className="space-y-4 py-4" dir="rtl">
        <Skeleton className="h-8 w-40" />
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="space-y-3 p-4">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-20 w-full" />
            </Card>
          ))}
        </div>
      </div>
    </Container>
  )
}
