// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/network/user-table/saas-users/
'use client'

import Link from 'next/link'
import { Card, CardHeader, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keen-icon'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

interface PayrollItem {
  id: string
  workDays: number
  totalIncome: number
  totalDeductions: number
  netPay: number
  personnel: {
    id: string
    firstName: string
    lastName: string
    personnelCode: string
    nationalCode: string
  }
}

interface Props {
  payrollItems: PayrollItem[]
}

export function PayrollItemsTable({ payrollItems }: Props) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">لیست پرسنل</h3>
          <Button variant="outline" size="sm">
            <KeenIcon icon="file-down" className="size-4 me-2" />
            خروجی Excel
          </Button>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ردیف</TableHead>
                <TableHead>کد پرسنلی</TableHead>
                <TableHead>نام و نام خانوادگی</TableHead>
                <TableHead>کد ملی</TableHead>
                <TableHead className="text-end">روز کاری</TableHead>
                <TableHead className="text-end">کل دریافتی</TableHead>
                <TableHead className="text-end">کسورات</TableHead>
                <TableHead className="text-end">خالص پرداختی</TableHead>
                <TableHead className="text-center">عملیات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payrollItems.map((item, index) => (
                <TableRow key={item.id}>
                  <TableCell>{index + 1}</TableCell>
                  <TableCell>
                    <span className="font-mono text-sm">
                      {item.personnel.personnelCode}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="font-medium">
                      {item.personnel.firstName} {item.personnel.lastName}
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="font-mono text-sm text-muted-foreground">
                      {item.personnel.nationalCode}
                    </span>
                  </TableCell>
                  <TableCell className="text-end">
                    <Badge variant="outline" size="sm">
                      {item.workDays} روز
                    </Badge>
                  </TableCell>
                  <TableCell className="text-end font-medium text-success">
                    {item.totalIncome.toLocaleString('fa-IR')}
                  </TableCell>
                  <TableCell className="text-end font-medium text-destructive">
                    {item.totalDeductions.toLocaleString('fa-IR')}
                  </TableCell>
                  <TableCell className="text-end font-semibold">
                    {item.netPay.toLocaleString('fa-IR')}
                  </TableCell>
                  <TableCell className="text-center">
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`/dashboard/payroll-items/${item.id}`}>
                      <KeenIcon icon="eye" className="size-4" />
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}
