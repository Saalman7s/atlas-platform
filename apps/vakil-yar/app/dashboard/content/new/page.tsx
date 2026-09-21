import { Container, Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { requireAuth, can } from '@/lib/current-user'
import { getOrCreateDraftProfile } from '@/lib/resume/profile-service'
import { PostEditor } from '../components/post-editor'
import { forbidden } from 'next/navigation'

export const metadata = { title: 'مقاله‌ی جدید' }

export default async function NewContentPage() {
  const user = await requireAuth()
  if (!(await can(user, 'content.publish'))) forbidden()

  const profile = await getOrCreateDraftProfile(user.id, user.name)

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>مقاله‌ی جدید</ToolbarTitle>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container className="py-5">
        <PostEditor post={null} profileSlug={profile.slug} />
      </Container>
    </>
  )
}
