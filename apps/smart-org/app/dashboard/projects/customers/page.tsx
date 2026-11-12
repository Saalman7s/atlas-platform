// app/dashboard/projects/customers — فهرست مشتریان ERP.
//
// SMO-M60 کارت ۱۶ — read-only DataGrid.
// source pattern: overview/page.tsx (server component با requirePmContext مستقیم).
// داده از _data.ts می‌آید؛ کامپوننت کلاینت CustomersTable جستجو و صفحه‌بندی می‌کند.
import { PageShell } from '@atlas/ui'
import { fetchCustomers } from './_data'
import { CustomersTable } from './_components/customers-table'
import { PmErrorShell } from '@/app/dashboard/projects/_components/pm-error'

export const metadata = { title: 'مشتری‌ها' }
export const dynamic = 'force-dynamic'

const TITLE = 'مشتری‌ها'
const DESC = 'فهرست مشتریان ERP محیط کاری شما'

export default async function CustomersPage() {
  try {
    const { items } = await fetchCustomers()
    return (
      <PageShell title={TITLE} description={DESC}>
        <CustomersTable items={items} />
      </PageShell>
    )
  } catch (e) {
    return <PmErrorShell error={e} title={TITLE} description={DESC} />
  }
}
