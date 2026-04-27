// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/components/user-profile.tsx
'use client'

import { toJalali } from '@atlas/persian-date'
import { Badge, Card, CardContent, Skeleton } from '@atlas/ui'
import type { PayrollContract } from '@atlas/database/payroll'

const ContractProfile = ({
  contract,
  isLoading,
}: {
  contract: (PayrollContract & {
    managerUser?: { name: string; email: string } | null
    _count?: { personnel: number }
  }) | undefined
  isLoading: boolean
}) => {
  const Loading = () => (
    <Card>
      <CardContent>
        <dl className="grid grid-cols-[auto_1fr] text-muted-foreground gap-3 text-sm mb-5">
          <div className="grid grid-cols-subgrid col-span-2 items-baseline">
            <dt className="flex md:w-64">
              <Skeleton className="h-6 w-24" />
            </dt>
            <dd>
              <Skeleton className="h-5 w-36" />
            </dd>
          </div>
          <div className="grid grid-cols-subgrid col-span-2 items-baseline">
            <dt>
              <Skeleton className="h-5 w-36" />
            </dt>
            <dd>
              <Skeleton className="h-5 w-48" />
            </dd>
          </div>
          <div className="grid grid-cols-subgrid col-span-2 items-baseline">
            <dt>
              <Skeleton className="h-5 w-20" />
            </dt>
            <dd>
              <Skeleton className="h-5 w-24" />
            </dd>
          </div>
          <div className="grid grid-cols-subgrid col-span-2 items-baseline">
            <dt>
              <Skeleton className="h-5 w-24" />
            </dt>
            <dd>
              <Skeleton className="h-5 w-20" />
            </dd>
          </div>
          <div className="grid grid-cols-subgrid col-span-2 items-baseline">
            <dt>
              <Skeleton className="h-5 w-36" />
            </dt>
            <dd>
              <Skeleton className="h-5 w-24" />
            </dd>
          </div>
          <div className="grid grid-cols-subgrid col-span-2 items-baseline">
            <dt>
              <Skeleton className="h-5 w-24" />
            </dt>
            <dd>
              <Skeleton className="h-5 w-36" />
            </dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  )

  const Content = () => {
    if (!contract) return null

    const statusVariant = contract.isActive ? 'success' : 'secondary'

    return (
      <Card>
        <CardContent>
          <dl className="grid grid-cols-[auto_1fr] gap-3 text-sm mb-5 [&_dt]:text-muted-foreground">
            <div className="grid grid-cols-subgrid col-span-2 items-baseline">
              <dt className="flex md:w-64">نام پیمان:</dt>
              <dd>{contract.name}</dd>
            </div>
            <div className="grid grid-cols-subgrid col-span-2 items-baseline">
              <dt>شماره پیمان:</dt>
              <dd>{contract.contractNumber || 'ثبت نشده'}</dd>
            </div>
            <div className="grid grid-cols-subgrid col-span-2 items-baseline">
              <dt>استان:</dt>
              <dd>{contract.province || 'ثبت نشده'}</dd>
            </div>
            <div className="grid grid-cols-subgrid col-span-2 items-baseline">
              <dt>شهر:</dt>
              <dd>{contract.city || 'ثبت نشده'}</dd>
            </div>
            <div className="grid grid-cols-subgrid col-span-2 items-baseline">
              <dt>تاریخ شروع:</dt>
              <dd>{toJalali(contract.startDate)}</dd>
            </div>
            <div className="grid grid-cols-subgrid col-span-2 items-baseline">
              <dt>تاریخ پایان:</dt>
              <dd>
                {contract.endDate ? toJalali(contract.endDate) : 'نامحدود'}
              </dd>
            </div>
            <div className="grid grid-cols-subgrid col-span-2 items-baseline">
              <dt>مدیر مالی:</dt>
              <dd>
                {contract.managerUser
                  ? `${contract.managerUser.name} (${contract.managerUser.email})`
                  : 'تعیین نشده'}
              </dd>
            </div>
            <div className="grid grid-cols-subgrid col-span-2 items-baseline">
              <dt>تعداد پرسنل:</dt>
              <dd>{contract._count?.personnel || 0} نفر</dd>
            </div>
            <div className="grid grid-cols-subgrid col-span-2 items-baseline">
              <dt>وضعیت:</dt>
              <dd>
                <Badge variant={statusVariant} appearance="ghost">
                  {contract.isActive ? 'فعال' : 'غیرفعال'}
                </Badge>
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>
    )
  }

  return isLoading || !contract ? <Loading /> : <Content />
}

export default ContractProfile
