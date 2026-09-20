// فهرست مقالات وکیل جاری — گیت موقت روی document.archive.manage (طرح طلایی)؛
// content.publish هنوز به lib/auth/plans.ts اضافه نشده، رجوع به گزارش پایان کار.
import Link from 'next/link'
import { Container, Toolbar, ToolbarHeading, ToolbarTitle, Button } from '@atlas/ui'
import { requireAuth, can } from '@/lib/current-user'
import { getOrCreateDraftProfile } from '@/lib/resume/profile-service'
import { listPostsForProfile } from '@/lib/content/post-service'
import { PostList } from './components/post-list'

export const metadata = { title: 'مقالات من' }

export default async function ContentListPage() {
  const user = await requireAuth()
  // الگو از app/dashboard/clients/page.tsx: گیت ماژول با can()، نه شرط دستی روی roleKey.
  if (!(await can(user, 'document.archive.manage'))) throw new Error('FORBIDDEN')

  const profile = await getOrCreateDraftProfile(user.id, user.name)
  const posts = await listPostsForProfile(profile.id)

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>مقالات من</ToolbarTitle>
          </ToolbarHeading>
          <Button asChild variant="primary">
            <Link href="/dashboard/content/new">مقاله‌ی جدید</Link>
          </Button>
        </Toolbar>
      </Container>
      <Container className="py-5">
        <PostList posts={posts} />
      </Container>
    </>
  )
}
