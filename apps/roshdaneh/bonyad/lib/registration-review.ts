import { z } from 'zod'

export const registrationReviewSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  note: z.string().trim().max(1000).optional(),
  identityVerified: z.boolean().default(false),
  wantsItekaf: z.boolean().default(false),
  clubMembershipVerified: z.boolean().default(false),
}).refine((value) => value.status !== 'APPROVED' || value.identityVerified, {
  message: 'برای تأیید عضویت باید مشاهده و تطبیق مدرک هویتی را تأیید کنید.',
}).refine((value) => value.status !== 'APPROVED' || !value.wantsItekaf || value.clubMembershipVerified, {
  message: 'برای تأیید پیش‌ثبت‌نام اعتکاف، بررسی عضویت باشگاهی لازم است.',
}).refine((value) => value.status !== 'APPROVED' || !value.clubMembershipVerified || value.identityVerified, {
  message: 'تأیید عضویت باشگاهی فقط پس از تطبیق مدرک هویتی ثبت می‌شود.',
})

export const identityDocumentMimes = ['image/jpeg', 'image/png', 'image/webp'] as const

export function hasIdentityEvidence(document: Uint8Array | null, mime: string | null): boolean {
  return Boolean(document?.byteLength && mime && identityDocumentMimes.some((supported) => supported === mime))
}
