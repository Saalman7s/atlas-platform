'use client'
// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/network/user-table/page.tsx

import { use } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'

export default function ContractPersonnelPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)

  const { data: personnelData, isLoading } = useQuery({
    queryKey: ['contract-personnel', id],
    queryFn: () => fetch(`/api/payroll-personnel?contractId=${id}`).then((r) => r.json()),
  })

  const personnel = personnelData?.data || []

  if (isLoading) {
    return <div>در حال بارگذاری...</div>
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>لیست پرسنل</CardTitle>
      </CardHeader>
      <CardContent>
        {personnel.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            هیچ پرسنلی برای این پیمان ثبت نشده است
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-start p-3 text-sm font-medium">نام و نام خانوادگی</th>
                  <th className="text-start p-3 text-sm font-medium">کد ملی</th>
                  <th className="text-start p-3 text-sm font-medium">کد پرسنلی</th>
                  <th className="text-start p-3 text-sm font-medium">موبایل</th>
                  <th className="text-start p-3 text-sm font-medium">وضعیت</th>
                </tr>
              </thead>
              <tbody>
                {personnel.map((person: any) => (
                  <tr key={person.id} className="border-b hover:bg-accent/50">
                    <td className="p-3 text-sm">
                      {person.firstName} {person.lastName}
                    </td>
                    <td className="p-3 text-sm">{person.nationalCode}</td>
                    <td className="p-3 text-sm">{person.personnelCode}</td>
                    <td className="p-3 text-sm">{person.mobile}</td>
                    <td className="p-3 text-sm">
                      <span className={person.isActive ? 'text-success' : 'text-muted-foreground'}>
                        {person.isActive ? 'فعال' : 'غیرفعال'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
