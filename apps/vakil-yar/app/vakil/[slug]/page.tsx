// صفحه‌ی عمومی رزومه‌ی وکیل — Server Component، بدون داده‌ی حیاتی روی کلاینت.
// رجوع به docs/vakil-yar/features/RESUME_SEO.md و
// docs/vakil-yar/features/resume-templates-and-content.md (بخش الف — قالب‌های انتخابی).
//
// قاعده‌ی معماری: این فایل فقط دیتا را بار می‌کند، JSON-LD را می‌سازد و notFound/پیش‌نمایش
// را گیت می‌کند. رندر بصری به‌طور کامل به قالب انتخابی (templates/) واگذار می‌شود — قالب
// فقط ظاهر را عوض می‌کند، این‌جا هرگز به templateKey برای تصمیم‌گیری در مورد JSON-LD یا
// notFound نگاه نمی‌شود.
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import Link from 'next/link'
import { Container } from '@atlas/ui'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { canPlatformAdmin } from '@/lib/auth/platform-admin'
import { profileUrl, postUrl, getSiteUrl } from '@/lib/resume/site'
import { buildAttorneyJsonLd, buildPersonJsonLd } from '@/lib/resume/jsonld'
import { branding } from '@/config/branding'
import { DEFAULT_RESUME_TEMPLATE, isResumeTemplateKey } from '@/lib/resume/constants'
import { ProfilePreviewBanner } from './components/preview-banner'
import { ResumeSection } from './components/resume-section'
import { TEMPLATE_COMPONENTS } from './templates'

const PROFILE_INCLUDE = {
  user: { include: { memberships: { take: 1, orderBy: { createdAt: 'asc' as const } } } },
  specialties: true,
  educations: true,
  workExperiences: true,
  certifications: true,
  publications: true,
  languages: true,
  associationMemberships: true,
} as const

async function findProfileByRawOrDecodedSlug(slug: string) {
  const direct = await db.lawyerProfile.findUnique({ where: { slug }, include: PROFILE_INCLUDE })
  if (direct) return direct
  // Next.js/Turbopack گاهی segment داینامیک غیرلاتین (فارسی) را در generateMetadata
  // درست دیکود نمی‌کند و رشته‌ی خام percent-encoded را برمی‌گرداند — یک fallback دفاعی.
  try {
    const decoded = decodeURIComponent(slug)
    if (decoded !== slug) {
      return db.lawyerProfile.findUnique({ where: { slug: decoded }, include: PROFILE_INCLUDE })
    }
  } catch {
    // slug نامعتبر برای decode — نادیده بگیر
  }
  return null
}

async function loadPublicProfile(slug: string) {
  const profile = await findProfileByRawOrDecodedSlug(slug)
  if (!profile) return null
  if (profile.status === 'PUBLISHED') return { profile, preview: false }

  // پیش‌نمایش فقط برای PlatformAdmin با قابلیت profile.review — پروفایل تأییدنشده
  // هرگز برای بازدیدکننده‌ی عادی قابل مشاهده نیست (PROJECT_CONTEXT §۶ قاعده‌ی ۳).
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
    'profile.review'
  )
  if (!allowed) return null
  return { profile, preview: true }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const result = await loadPublicProfile(slug)
  if (!result) return { title: 'یافت نشد' }

  const { profile, preview } = result
  // پسوند نام برند را layout.tsx ریشه (title.template) اضافه می‌کند — اینجا تکرار نشود
  const title = `${profile.user.fullName} — وکیل پایه یک دادگستری در ${profile.city || 'ایران'}`
  const description = profile.bio?.slice(0, 160) || `پروفایل حرفه‌ای ${profile.user.fullName}، وکیل دادگستری، در ${branding.name}`

  return {
    title,
    description,
    alternates: { canonical: profileUrl(profile.slug) },
    robots: preview ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: {
      title,
      description,
      url: profileUrl(profile.slug),
      images: profile.photoUrl ? [{ url: profile.photoUrl }] : undefined,
      type: 'profile',
    },
  }
}

export default async function LawyerPublicProfilePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const result = await loadPublicProfile(slug)
  if (!result) notFound()

  const { profile, preview } = result
  const roleKey = profile.user.memberships[0]?.roleKey ?? 'INDEPENDENT'
  const attorneyJsonLd = buildAttorneyJsonLd(profile)
  const personJsonLd = buildPersonJsonLd(profile)
  // ایندکس مستقیم روی رجیستری، نه فراخوانی یک تابع — eslint-plugin-react-hooks
  // (react-hooks/static-components) هر نتیجه‌ی CallExpression که به‌عنوان تگ JSX
  // رندر شود را «ساخت کامپوننت حین رندر» تشخیص می‌دهد، حتی وقتی تابع صرفاً یک
  // entry ثابت از یک Record برمی‌گرداند (مثل getResumeTemplate پیشین). رجوع به
  // کامنت بالای TEMPLATE_COMPONENTS در templates/index.ts.
  const ResumeTemplate = isResumeTemplateKey(profile.templateKey)
    ? TEMPLATE_COMPONENTS[profile.templateKey]
    : TEMPLATE_COMPONENTS[DEFAULT_RESUME_TEMPLATE]

  // مقالات منتشرشده‌ی همین وکیل (بخش ب سند) — لینک متقابل پروفایل ↔ مقالات. مستقل از
  // قالب/JSON-LD رزومه نگه داشته شده، عیناً همان قاعده‌ی «قالب فقط ظاهر را عوض می‌کند».
  const posts = await db.lawyerPost.findMany({
    where: { profileId: profile.id, status: 'PUBLISHED' },
    orderBy: { publishedAt: 'desc' },
    select: { id: true, slug: true, title: true, excerpt: true },
  })

  return (
    <Container className="space-y-5 py-8">
      {/* JSON-LD مستقل از قالب — هرگز به templateKey وابسته نیست (معیار پذیرش الف-۵) */}
      {/* eslint-disable-next-line @next/next/no-sync-scripts */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(attorneyJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }} />

      {preview && <ProfilePreviewBanner />}

      <ResumeTemplate profile={profile} roleKey={roleKey} />

      {posts.length > 0 && (
        <ResumeSection title="مقالات">
          <ul className="space-y-2">
            {posts.map((post) => (
              <li key={post.id}>
                <Link href={postUrl(profile.slug, post.slug)} className="font-medium text-primary hover:underline">
                  {post.title}
                </Link>
                {post.excerpt && <p className="text-sm text-muted-foreground">{post.excerpt}</p>}
              </li>
            ))}
          </ul>
        </ResumeSection>
      )}

      <p className="text-center text-xs text-muted-foreground">{getSiteUrl()}</p>
    </Container>
  )
}
