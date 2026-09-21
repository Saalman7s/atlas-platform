import { Container, Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { requireAuth, requireTenantPage, can } from '@/lib/current-user'
import { getLetterheadContext } from '@/lib/letterhead/letterhead-service'
import { LetterheadPanel } from './components/letterhead-panel'

export const metadata = { title: 'سربرگ و مهر' }

export default async function LetterheadPage() {
  await requireAuth()
  const { user, tenantId } = await requireTenantPage()

  const [context, canUploadCustom] = await Promise.all([
    getLetterheadContext(user, tenantId),
    can(user, 'letterhead.custom.upload'),
  ])

  return (
    <>
      {/* برخلاف بقیه‌ی صفحات این عمداً از PageShell استفاده نمی‌کند (کامپوننت مشترک
          بیرون از مالکیت این تسک) — عنوان صفحه باید موقع چاپ مخفی شود که کاغذ سربرگ
          با متن «سربرگ و مهر / توضیحات» شروع نشود؛ PageShell این را پشتیبانی نمی‌کند. */}
      <Container className="print-hidden">
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>سربرگ و مهر</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              سربرگ پیش‌فرض سامانه یا سربرگ اختصاصی شما، به‌همراه مهر وکالت — با خروجی چاپی
            </p>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container className="space-y-5 pb-10">
        <LetterheadPanel context={context} canUploadCustom={canUploadCustom} />
      </Container>
    </>
  )
}
