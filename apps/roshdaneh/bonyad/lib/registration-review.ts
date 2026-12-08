import { z } from 'zod'

export const registrationReviewSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  note: z.string().trim().max(1000).optional(),
  identityVerified: z.boolean().default(false),
}).refine((value) => value.status !== 'APPROVED' || value.identityVerified, {
  message: 'برای تأیید عضویت باید مشاهده و تطبیق مدرک هویتی را تأیید کنید.',
})

export function hasIdentityEvidence(document: Uint8Array | null, mime: string | null): boolean {
  return Boolean(document?.byteLength && mime && ['image/jpeg', 'image/png', 'image/webp'].includes(mime))
}
