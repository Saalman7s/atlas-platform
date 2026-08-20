// صف بررسی رزومه — فقط برای PlatformAdmin (مستقل از Tenant). این صفحه بخشی از هسته‌ی
// مدیریت پلتفرم است، نه یک ماژول قابل‌واگذاری (رجوع به PROJECT_CONTEXT §۹).
import { Container, Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { requirePlatformCapability } from '@/lib/auth/platform-admin'
import { db } from '@/lib/db'
import { ReviewQueue } from './components/review-queue'

export default async function ResumeReviewPage() {
  await requirePlatformCapability('profile.review')

  const profiles = await db.lawyerProfile.findMany({
    where: { status: 'SUBMITTED' },
    include: { user: true, specialties: true },
    orderBy: { updatedAt: 'asc' },
  })

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>صف بررسی رزومه‌ها</ToolbarTitle>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container className="py-5">
        <ReviewQueue profiles={profiles} />
      </Container>
    </>
  )
}
