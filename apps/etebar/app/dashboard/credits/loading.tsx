import { Skeleton } from '@atlas/ui'
import { Container } from '@atlas/ui'
import { Card } from '@atlas/ui'

export default function CreditsLoading() {
  return (
    <Container>
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="h-28 animate-pulse bg-muted/30" />
          ))}
        </div>
        <Card className="space-y-3 p-5">
          <div className="flex gap-3 pb-2">
            <Skeleton className="h-9 w-64" />
            <Skeleton className="h-9 w-40" />
          </div>
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </Card>
      </div>
    </Container>
  )
}
