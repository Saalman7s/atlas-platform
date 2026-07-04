'use client'

import Link from 'next/link'
import { Card, CardContent, CardHeader, CardHeading, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'

export function DepositCreatedCard({ deposit }: { deposit: { id: string; receiptNumber: number } }) {
  return (
    <Card className="border-success/40 bg-success/5">
      <CardHeader>
        <CardHeading>
          <CardTitle>قبض امانت شماره {deposit.receiptNumber} با موفقیت ثبت شد</CardTitle>
        </CardHeading>
      </CardHeader>
      <CardContent>
        <Link href={`/dashboard/deposits/${deposit.id}/print`} target="_blank">
          <Button type="button" variant="primary">
            <KeenIcon icon="printer" className="me-1 text-xs" />
            نمایش و چاپ قبض
          </Button>
        </Link>
      </CardContent>
    </Card>
  )
}
