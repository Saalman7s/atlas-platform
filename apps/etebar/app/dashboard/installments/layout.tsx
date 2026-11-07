import { ReactNode } from 'react'
import { requireAuth } from '@/lib/current-user'
import { isCreditLocked, CREDIT_COMING_SOON } from '@/lib/credit-module'
import { ComingSoon, Container } from '@atlas/ui'

// قفل «سامانه اعتبار» — صفحه سر جایش می‌ماند (۲۰۰)، فقط محتوا «به‌زودی» می‌شود (credit-module-toggle کارت ۰۲).
export default async function Layout({ children }: { children: ReactNode }) {
  const user = await requireAuth()
  if (await isCreditLocked(user)) {
    return (
      <Container>
        <ComingSoon {...CREDIT_COMING_SOON} />
      </Container>
    )
  }
  return <>{children}</>
}
