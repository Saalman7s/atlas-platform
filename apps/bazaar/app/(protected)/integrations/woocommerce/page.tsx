// فاز ۲۴ (docs/bazaar/features/accounting-suite.md بخش ۶) — ووکامرس.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { PageShell, ComingSoon } from '@atlas/ui'
import { WooCommerceTable } from './components/woocommerce-table'

export const metadata = { title: 'ووکامرس | بازار' }

export default async function WooCommercePage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <PageShell title="ووکامرس" description="همگام‌سازی دوطرفهٔ کالا، قیمت، موجودی و سفارش" comingSoon expectedSprint="۲۴">
      <ComingSoon
        variant="overlay"
        title="یکپارچه‌سازی ووکامرس"
        expectedSprint="۲۴"
        icon="basket-ok"
        description="کالا و قیمت و موجودی از بازار به سایت؛ سفارش از سایت به فاکتور در بازار و از آن‌جا سند حسابداری. با نگاشت SKU/بارکد و لاگ خطای قابل‌مشاهده."
        bullets={[
          'همگام‌سازی دوطرفهٔ کالا، قیمت و موجودی',
          'تبدیل خودکار سفارش سایت به فاکتور بازار',
          'نگاشت SKU/بارکد و صف همگام‌سازی',
          'لاگ خطای قابل‌مشاهده برای کاربر، نه فقط تماس با پشتیبانی',
        ]}
      >
        <WooCommerceTable />
      </ComingSoon>
    </PageShell>
  )
}
