'use client'

import { Card, CardContent, Button } from '@atlas/ui'

export default function PaymentPage() {
  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <h1 className="text-xl font-black">پرداخت</h1>
      <Card>
        <CardContent className="p-4">
          <p className="text-sm text-muted-foreground">درگاه پرداخت رشدانه+</p>
        </CardContent>
      </Card>
      <Button className="w-full">پرداخت</Button>
    </div>
  )
}