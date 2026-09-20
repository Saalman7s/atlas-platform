// صفحه‌ی عمومی مقاله‌ی وکیل — ذیل مسیر همان پروفایل (/vakil/[slug]/[postSlug])، نه
// /blog و نه زیردامنه، تا اعتبار سئوی همان پروفایل را بسازد. رجوع به
// docs/vakil-yar/features/resume-templates-and-content.md بخش ب-۳ و
// app/vakil/[slug]/page.tsx (همان الگوی notFound/پیش‌نمایش برای رزومه).
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { Container, Card, CardContent } from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { canPlatformAdmin } from '@/lib/auth/platform-admin'
import { profileUrl, postUrl, getSiteUrl } from '@/lib/resume/site'
import { resolveRawOrDecodedSlug } from '@/lib/resume/slug'
import { buildArticleJsonLd } from '@/lib/content/jsonld'
import { branding } from '@/config/branding'
import { PostPreviewBanner } from './components/post-preview-banner'

async function loadPublicPost(profileSlug: string, postSlug: string) {
  const profile = await resolveRawOrDecodedSlug(
    (slug) => db.lawyerProfile.findUnique({ where: { slug }, include: { user: true } }),
    profileSlug
  )
  if (!profile) return null

  const post = await resolveRawOrDecodedSlug(
    (slug) => db.lawyerPost.findUnique({ where: { profileId_slug: { profileId: profile.id, slug } } }),
    postSlug
  )
  if (!post) return null

  if (post.status === 'PUBLISHED') return { post, profile, preview: false }

  // پیش‌نمایش فقط برای PlatformAdmin با قابلیت content.review — مقاله‌ی تأییدنشده هرگز
  // برای بازدیدکننده‌ی عادی قابل مشاهده نیست (همان قاعده‌ی S1-E برای پروفایل).
  const session = await getServerSession(authOptions)
  if (!session?.user) return null
  const allowed = await canPlatformAdmin(
    {
      id: session.user.id,
      name: session.user.name,
      mobile: session.user.mobile,
      isPlatformAdmin: session.user.isPlatformAdmin,
      platformRole: session.user.platformRole,
    },
    'content.review'
  )
  if (!allowed) return null
  return { post, profile, preview: true }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; postSlug: string }>
}): Promise<Metadata> {
  const { slug, postSlug } = await params
  const result = await loadPublicPost(slug, postSlug)
  if (!result) return { title: 'یافت نشد' }

  const { post, profile, preview } = result
  const title = post.metaTitle || post.title
  const description = post.metaDescription || post.excerpt || `مقاله‌ی حقوقی از ${profile.user.fullName} در ${branding.name}`

  return {
    title,
    description,
    alternates: { canonical: postUrl(profile.slug, post.slug) },
    robots: preview ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: {
      title,
      description,
      url: postUrl(profile.slug, post.slug),
      images: post.coverUrl ? [{ url: post.coverUrl }] : undefined,
      type: 'article',
    },
  }
}

export default async function LawyerPostPage({
  params,
}: {
  params: Promise<{ slug: string; postSlug: string }>
}) {
  const { slug, postSlug } = await params
  const result = await loadPublicPost(slug, postSlug)
  if (!result) notFound()

  const { post, profile, preview } = result
  const articleJsonLd = buildArticleJsonLd({ ...post, profile: { slug: profile.slug, user: { fullName: profile.user.fullName } } })

  return (
    <Container className="space-y-5 py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }} />

      {preview && <PostPreviewBanner />}

      <article className="space-y-4">
        <header className="space-y-2">
          <h1 className="text-2xl font-bold">{post.title}</h1>
          <div className="text-sm text-muted-foreground">
            {/* لینک متقابل مقاله ↔ پروفایل */}
            نویسنده: <Link href={profileUrl(profile.slug)} className="text-primary hover:underline">{profile.user.fullName}</Link>
            {post.publishedAt && <> · {toJalali(post.publishedAt)}</>}
          </div>
        </header>

        <Card>
          <CardContent className="py-6">
            <div
              className="prose prose-sm dark:prose-invert max-w-none"
              // contentHtml همیشه پیش از ذخیره در سرور با allow-list پاک‌سازی شده
              // (lib/content/sanitize.ts) — هرگز HTML خام کاربر نیست.
              dangerouslySetInnerHTML={{ __html: post.contentHtml }}
            />
          </CardContent>
        </Card>

        <div>
          <Link href={profileUrl(profile.slug)} className="text-sm text-primary hover:underline">
            ← بازگشت به پروفایل {profile.user.fullName}
          </Link>
        </div>
      </article>

      <p className="text-center text-xs text-muted-foreground">{getSiteUrl()}</p>
    </Container>
  )
}
