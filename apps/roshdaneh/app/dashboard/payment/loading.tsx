import { Button, Card, CardContent, Container, Skeleton, Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle } from '@atlas/ui'

export default function PaymentLoading() {
  return (
    <Container>
      <Toolbar>
        <ToolbarHeading>
          <ToolbarTitle>پرداخت‌ها</ToolbarTitle>
        </ToolbarHeading>
        <ToolbarActions>
          <Button size="sm" variant="outline" disabled>
            تازه‌سازی
          </Button>
        </ToolbarActions>
      </Toolbar>

      <Card>
        <CardContent className="flex items-start gap-3 p-4">
          <Skeleton className="h-9 w-9 rounded-lg" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <div className="space-y-3 p-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    </Container>
  )
}
