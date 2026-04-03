import { Card, CardContent } from "@/components/ui/card"

export default function LoginLoading() {
  return (
    <Card className="w-full p-8 flex flex-col items-center gap-4">
      <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      <p className="text-muted-foreground text-sm">در حال بارگذاری...</p>
    </Card>
  )
}
