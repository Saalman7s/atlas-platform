import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@etebar/database'

export const metadata = { title: 'داشبورد' }

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)

  const [contractCount, personnelCount, payslipCount] = await Promise.all([
    prisma.payrollContract.count({ where: { isActive: true } }),
    prisma.payrollPersonnel.count({ where: { isActive: true } }),
    prisma.payslip.count(),
  ])

  return (
    <div className="container-fluid py-5">
      <h1 className="text-2xl font-bold mb-6">سامانه فیش حقوقی</h1>
      <p className="text-muted-foreground mb-8">خوش آمدید، {session?.user?.name}</p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card p-5">
          <div className="text-3xl font-bold text-primary">{contractCount}</div>
          <div className="text-sm text-muted-foreground mt-1">پیمان فعال</div>
        </div>
        <div className="card p-5">
          <div className="text-3xl font-bold text-primary">{personnelCount}</div>
          <div className="text-sm text-muted-foreground mt-1">پرسنل فعال</div>
        </div>
        <div className="card p-5">
          <div className="text-3xl font-bold text-primary">{payslipCount}</div>
          <div className="text-sm text-muted-foreground mt-1">فیش ثبت شده</div>
        </div>
      </div>
    </div>
  )
}
