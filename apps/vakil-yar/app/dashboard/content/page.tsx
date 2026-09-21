// فهرست مقالات وکیل جاری — گیت روی content.publish (طرح طلایی)؛ هر سه نقش که طرح
// طلایی گرفته‌اند این قابلیت را دارند، رجوع به lib/auth/plans.ts.
import Link from 'next/link'
import { Container, Toolbar, ToolbarHeading, ToolbarTitle, Button } from '@atlas/ui'
import { requireAuth, can } from '@/lib/current-user'
import { getOrCreateDraftProfile } from '@/lib/resume/profile-service'
import { listPostsForProfile } from '@/lib/content/post-service'
import { PostList } from './components/post-list'
import { forbidden } from 'next/navigation'

export const metadata = { title: 'مقالات من' }

export default async function ContentListPage() {
  const user = await requireAuth()
  // الگو از app/dashboard/clients/page.tsx: گیت ماژول با can()، نه شرط دستی روی roleKey.
  if (!(await can(user, 'content.publish'))) forbidden()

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
