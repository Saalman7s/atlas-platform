// Source: apps/bazaar/app/(protected)/suppliers/page.tsx (محافظت سمت سرور + Container)
//
// مدیریت کمپین قیمت جشنواره — docs/bazaar/features/price-campaigns.md. فقط ADMIN/SUPER_ADMIN
// می‌بینند؛ اعمال کمپین در فروش (POS) برای هر نقشی کار می‌کند — این صفحه فقط مدیریت است.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { Container } from '@atlas/ui'
import { CampaignList } from './components/campaign-list'
import { NewCampaignButton } from './components/new-campaign-button'

export const metadata = { title: 'کمپین قیمت جشنواره | بازار' }

export default async function PriceCampaignsPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <div className="flex items-center flex-wrap gap-2.5 justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold text-foreground">کمپین قیمت جشنواره</h1>
          <span className="text-sm text-muted-foreground">
            قیمت جشنواره از قیمت پایه، با درصد + گرد کردن + تعدیل جذاب ساخته می‌شود — قیمت پایه دست‌نخورده می‌ماند
          </span>
        </div>
        <NewCampaignButton />
      </div>

      <CampaignList />
    </Container>
  )
}
