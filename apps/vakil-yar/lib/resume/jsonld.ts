// JSON-LD نوع Attorney (زیرمجموعه‌ی LegalService) + Person — رجوع به
// docs/vakil-yar/features/RESUME_SEO.md («پرتأثیرترین آیتم برای جست‌وجوی نام»).
import { profileUrl } from './site'
import { serviceMethodLabel } from './constants'
import type {
  LawyerAssociationMembership,
  LawyerEducation,
  LawyerProfile,
  Specialty,
  User,
} from '@/lib/db'

export type PublicProfileForJsonLd = LawyerProfile & {
  user: User
  specialties: Specialty[]
  educations: LawyerEducation[]
  associationMemberships: LawyerAssociationMembership[]
}

export function buildAttorneyJsonLd(profile: PublicProfileForJsonLd): Record<string, unknown> {
  const url = profileUrl(profile.slug)

  return {
    '@context': 'https://schema.org',
    '@type': ['Attorney', 'LegalService'],
    name: profile.user.fullName,
    url,
    image: profile.photoUrl || undefined,
    description: profile.bio || undefined,
    address: profile.city
      ? {
          '@type': 'PostalAddress',
          addressLocality: profile.city,
          addressRegion: profile.province || undefined,
          addressCountry: 'IR',
          streetAddress: profile.officeAddress || undefined,
        }
      : undefined,
    telephone: profile.contactPhone || undefined,
    email: profile.contactEmail || undefined,
    areaServed: profile.city || undefined,
    knowsAbout: profile.specialties.map((s) => s.label),
    memberOf: [
      profile.barAssociation ? { '@type': 'Organization', name: profile.barAssociation } : undefined,
      ...profile.associationMemberships.map((a) => ({ '@type': 'Organization', name: a.name })),
    ].filter(Boolean),
    alumniOf: profile.educations.map((e) => ({
      '@type': 'EducationalOrganization',
      name: e.institution,
    })),
    availableService: profile.serviceMethods.map((m) => serviceMethodLabel(m)),
    identifier: profile.licenseNumber || undefined,
    hasCredential: profile.licenseVerified
      ? {
          '@type': 'EducationalOccupationalCredential',
          credentialCategory: 'پروانه‌ی وکالت',
          identifier: profile.licenseNumber || undefined,
        }
      : undefined,
    mainEntityOfPage: url,
  }
}

export function buildPersonJsonLd(profile: PublicProfileForJsonLd): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: profile.user.fullName,
    url: profileUrl(profile.slug),
    image: profile.photoUrl || undefined,
    jobTitle: 'وکیل دادگستری',
    address: profile.city
      ? { '@type': 'PostalAddress', addressLocality: profile.city, addressRegion: profile.province || undefined, addressCountry: 'IR' }
      : undefined,
    telephone: profile.contactPhone || undefined,
    email: profile.contactEmail || undefined,
  }
}
