// مدیریت تأمین‌کننده — تا امروز فقط راه ساختنش کشوی «ساختن درجا»ی فرم محصول بود
// (apps/bazaar/app/(protected)/products/components/supplier-select.tsx) که فقط
// POST findOrCreate می‌زند؛ نه ویرایش داشت، نه فهرست کامل، نه غیرفعال‌سازی.
// Source: apps/bazaar/app/(protected)/purchases/page.tsx (محافظت سمت سرور + Container)
//
// ⚠️ این صفحهٔ **مدیریت** است، نه تسویه. تسویهٔ بدهی/پرداختی تأمین‌کننده در
// /settlement/suppliers است — این‌جا فقط لینک می‌دهد، محاسبه‌اش را تکرار نمی‌کند.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { Container } from '@atlas/ui'
import { SupplierList } from './components/supplier-list'
import { NewSupplierButton } from './components/new-supplier-button'

export const metadata = { title: 'تأمین‌کنندگان | بازار' }

export default async function SuppliersPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <div className="flex items-center flex-wrap gap-2.5 justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold text-foreground">تأمین‌کنندگان</h1>
          <span className="text-sm text-muted-foreground">
            ثبت، ویرایش و غیرفعال‌سازی تأمین‌کننده‌ها — بدون حذف واقعی
          </span>
        </div>
        <NewSupplierButton />
      </div>

      <SupplierList />
    </Container>
  )
}
