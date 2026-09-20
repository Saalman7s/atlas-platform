// JSON-LD نوع Article برای مقالات وکیل — author به Attorney همان پروفایل ارجاع می‌دهد
// (Attorney زیرمجموعه‌ی LegalService ← LocalBusiness ← Organization در schema.org است،
// پس برای Article.author که Person|Organization می‌خواهد معتبر است). رجوع به
// docs/vakil-yar/features/resume-templates-and-content.md بخش ب-۳ و lib/resume/jsonld.ts.
import { postUrl, profileUrl } from '@/lib/resume/site'
import type { LawyerPost, User } from '@/lib/db'

export type PostForJsonLd = LawyerPost & {
  profile: { slug: string; user: Pick<User, 'fullName'> }
}

export function buildArticleJsonLd(post: PostForJsonLd): Record<string, unknown> {
  const url = postUrl(post.profile.slug, post.slug)

  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.excerpt || post.metaDescription || undefined,
    image: post.coverUrl || undefined,
    datePublished: post.publishedAt ? post.publishedAt.toISOString() : undefined,
    dateModified: post.updatedAt.toISOString(),
    mainEntityOfPage: url,
    url,
    author: {
      '@type': 'Attorney',
      name: post.profile.user.fullName,
      url: profileUrl(post.profile.slug),
    },
  }
}
