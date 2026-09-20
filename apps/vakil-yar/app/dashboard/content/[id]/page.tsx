import { notFound } from 'next/navigation'
import { Container, Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { requireAuth, can } from '@/lib/current-user'
import { getOrCreateDraftProfile } from '@/lib/resume/profile-service'
import { getOwnedPost, PostValidationError } from '@/lib/content/post-service'
import { PostEditor } from '../components/post-editor'

export const metadata = { title: 'ویرایش مقاله' }

export default async function EditContentPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAuth()
  if (!(await can(user, 'document.archive.manage'))) throw new Error('FORBIDDEN')

  const { id } = await params
  const profile = await getOrCreateDraftProfile(user.id, user.name)

  // JSX هرگز داخل try/catch ساخته نمی‌شود (React خطای رندر را در try/catch نمی‌گیرد) —
  // فقط دیتا اینجا واکشی می‌شود، notFound() بیرون از catch صدا زده می‌شود.
  let post: Awaited<ReturnType<typeof getOwnedPost>> | null = null
  try {
    post = await getOwnedPost(profile.id, id)
  } catch (error) {
    if (!(error instanceof PostValidationError)) throw error
  }
  if (!post) notFound()

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>{post.title}</ToolbarTitle>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container className="py-5">
        <PostEditor post={post} profileSlug={profile.slug} />
      </Container>
    </>
  )
}
