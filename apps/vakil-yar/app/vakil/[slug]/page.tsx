// صفحه‌ی عمومی رزومه‌ی وکیل — Server Component، بدون داده‌ی حیاتی روی کلاینت.
// رجوع به docs/vakil-yar/features/RESUME_SEO.md.
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Image from 'next/image'
import { getServerSession } from 'next-auth/next'
import { Container, Card, CardHeader, CardTitle, CardContent, Badge, KeenIcon } from '@atlas/ui'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { canPlatformAdmin } from '@/lib/auth/platform-admin'
import { profileUrl, getSiteUrl } from '@/lib/resume/site'
import { serviceMethodLabel, lawyerLevelLabel } from '@/lib/resume/constants'
import { buildAttorneyJsonLd, buildPersonJsonLd } from '@/lib/resume/jsonld'
import { branding } from '@/config/branding'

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

  return (
    <Container className="space-y-5 py-8">
      {/* eslint-disable-next-line @next/next/no-sync-scripts */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(attorneyJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }} />

      {preview && (
        <div className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm text-warning-foreground">
          حالت پیش‌نمایش — این رزومه هنوز منتشر نشده و برای عموم قابل مشاهده نیست.
        </div>
      )}

      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-8 text-center">
          <div className="relative flex size-28 items-center justify-center overflow-hidden rounded-full border bg-muted">
            {profile.photoUrl ? (
              <Image src={profile.photoUrl} alt={profile.user.fullName} fill className="object-cover" />
            ) : (
              <KeenIcon icon="user" className="text-4xl text-muted-foreground" />
            )}
          </div>
          <div>
            <h1 className="text-xl font-semibold">{profile.user.fullName}</h1>
            <p className="text-sm text-muted-foreground">{lawyerLevelLabel(roleKey)} {profile.city ? `— ${profile.city}` : ''}</p>
          </div>
          {profile.licenseVerified && (
            <Badge variant="success" className="gap-1.5">
              <KeenIcon icon="verify" className="text-sm" />
              پروانه‌ی تأییدشده
            </Badge>
          )}
          {profile.specialties.length > 0 && (
            <div className="flex flex-wrap justify-center gap-1.5">
              {profile.specialties.map((s) => (
                <Badge key={s.id} variant="secondary">{s.label}</Badge>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {profile.bio && (
        <Card>
          <CardHeader><CardTitle>درباره‌ی من</CardTitle></CardHeader>
          <CardContent><p className="whitespace-pre-line text-sm text-muted-foreground">{profile.bio}</p></CardContent>
        </Card>
      )}

      {profile.educations.length > 0 && (
        <Card>
          <CardHeader><CardTitle>تحصیلات</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {profile.educations.map((e) => (
              <p key={e.id} className="text-sm text-muted-foreground">
                {e.degree}{e.fieldOfStudy ? ` — ${e.fieldOfStudy}` : ''} — {e.institution}{e.graduationYear ? ` (${e.graduationYear})` : ''}
              </p>
            ))}
          </CardContent>
        </Card>
      )}

      {profile.workExperiences.length > 0 && (
        <Card>
          <CardHeader><CardTitle>سوابق شغلی</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {profile.workExperiences.map((w) => (
              <p key={w.id} className="text-sm text-muted-foreground">
                {w.title} — {w.organization} {w.startYear ? `(${w.startYear}–${w.endYear || 'اکنون'})` : ''}
              </p>
            ))}
          </CardContent>
        </Card>
      )}

      {(profile.certifications.length > 0 || profile.publications.length > 0) && (
        <Card>
          <CardHeader><CardTitle>دوره‌ها، گواهی‌نامه‌ها و مقالات</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {profile.certifications.map((c) => (
              <p key={c.id} className="text-sm text-muted-foreground">{c.title}{c.issuer ? ` — ${c.issuer}` : ''}</p>
            ))}
            {profile.publications.map((p) => (
              <p key={p.id} className="text-sm text-muted-foreground">{p.title}</p>
            ))}
          </CardContent>
        </Card>
      )}

      {profile.caseHighlights && (
        <Card>
          <CardHeader><CardTitle>نمونه پرونده‌های موفق</CardTitle></CardHeader>
          <CardContent><p className="whitespace-pre-line text-sm text-muted-foreground">{profile.caseHighlights}</p></CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle>راه‌های ارتباط</CardTitle></CardHeader>
        <CardContent className="space-y-1 text-sm text-muted-foreground">
          {profile.serviceMethods.length > 0 && <p>نحوه‌ی ارائه: {profile.serviceMethods.map(serviceMethodLabel).join('، ')}</p>}
          {profile.officeAddress && <p>آدرس دفتر: {profile.officeAddress}</p>}
          {profile.workingHours && <p>ساعات کاری: {profile.workingHours}</p>}
          {profile.contactPhone && <p>تلفن: {profile.contactPhone}</p>}
          {profile.contactEmail && <p>ایمیل: {profile.contactEmail}</p>}
          {!profile.officeAddress && !profile.contactPhone && !profile.contactEmail && <p>هنوز اطلاعات تماسی ثبت نشده است.</p>}
        </CardContent>
      </Card>

      <p className="text-center text-xs text-muted-foreground">{getSiteUrl()}</p>
    </Container>
  )
}
