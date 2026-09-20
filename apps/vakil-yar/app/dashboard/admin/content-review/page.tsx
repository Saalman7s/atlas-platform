// صف بررسی مقالات — فقط برای PlatformAdmin (مستقل از Tenant)، رجوع به
// app/dashboard/admin/resume-review/page.tsx (الگوی یکسان).
import { Container, Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { requirePlatformCapability } from '@/lib/auth/platform-admin'
import { db } from '@/lib/db'
import { ReviewQueue } from './components/review-queue'

export default async function ContentReviewPage() {
  await requirePlatformCapability('content.review')

  const posts = await db.lawyerPost.findMany({
    where: { status: 'SUBMITTED' },
    include: { profile: { include: { user: true } } },
    orderBy: { updatedAt: 'asc' },
  })

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>صف بررسی مقالات</ToolbarTitle>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container className="py-5">
        <ReviewQueue posts={posts} />
      </Container>
    </>
  )
}
