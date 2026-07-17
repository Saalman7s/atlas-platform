import { Card, CardContent } from '@atlas/ui'

export function StatBox({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex flex-col gap-1">
          <span className="text-2xs font-medium text-muted-foreground">{label}</span>
          <span className="text-xl font-semibold text-foreground">{value}</span>
          {hint && <span className="text-2xs text-muted-foreground">{hint}</span>}
        </div>
      </CardContent>
    </Card>
  )
}
