// اسکیمای فرم ویرایش پروفایل رزومه — رجوع به docs/vakil-yar/features/RESUME_SEO.md
import { z } from 'zod'
import { RESUME_TEMPLATE_KEYS, DEFAULT_RESUME_TEMPLATE } from '@/lib/resume/constants'

const educationSchema = z.object({
  id: z.string().optional(),
  degree: z.string().min(1, 'مقطع الزامی است'),
  fieldOfStudy: z.string().optional().nullable(),
  institution: z.string().min(1, 'نام دانشگاه/مؤسسه الزامی است'),
  graduationYear: z.coerce.number().int().optional().nullable(),
})

const workExperienceSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1, 'سمت الزامی است'),
  organization: z.string().min(1, 'نام سازمان الزامی است'),
  startYear: z.coerce.number().int().optional().nullable(),
  endYear: z.coerce.number().int().optional().nullable(),
  description: z.string().optional().nullable(),
})

const certificationSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1, 'عنوان الزامی است'),
  issuer: z.string().optional().nullable(),
  year: z.coerce.number().int().optional().nullable(),
})

const publicationSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1, 'عنوان الزامی است'),
  url: z.string().url('آدرس نامعتبر است').optional().nullable().or(z.literal('')),
  year: z.coerce.number().int().optional().nullable(),
})

const languageSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, 'نام زبان الزامی است'),
  level: z.string().optional().nullable(),
})

const associationMembershipSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, 'نام انجمن الزامی است'),
  role: z.string().optional().nullable(),
})

export const resumeProfileSchema = z.object({
  bio: z.string().max(2000, 'حداکثر ۲۰۰۰ کاراکتر').optional().nullable(),
  photoUrl: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  province: z.string().optional().nullable(),
  barAssociation: z.string().optional().nullable(),
  licenseNumber: z.string().optional().nullable(),
  practiceStartYear: z.coerce.number().int().min(1300).max(1500).optional().nullable(),
  serviceMethods: z.array(z.enum(['IN_PERSON', 'PHONE', 'ONLINE'])).default([]),
  officeAddress: z.string().optional().nullable(),
  officeMapUrl: z.string().url('آدرس نامعتبر است').optional().nullable().or(z.literal('')),
  workingHours: z.string().optional().nullable(),
  contactPhone: z.string().optional().nullable(),
  contactEmail: z.string().email('ایمیل نامعتبر است').optional().nullable().or(z.literal('')),
  caseHighlights: z.string().max(4000, 'حداکثر ۴۰۰۰ کاراکتر').optional().nullable(),
  templateKey: z.enum(RESUME_TEMPLATE_KEYS).default(DEFAULT_RESUME_TEMPLATE),
  specialtyIds: z.array(z.string()).default([]),
  educations: z.array(educationSchema).default([]),
  workExperiences: z.array(workExperienceSchema).default([]),
  certifications: z.array(certificationSchema).default([]),
  publications: z.array(publicationSchema).default([]),
  languages: z.array(languageSchema).default([]),
  associationMemberships: z.array(associationMembershipSchema).default([]),
})

export type ResumeProfileInput = z.infer<typeof resumeProfileSchema>

export const rejectProfileSchema = z.object({
  reason: z.string().min(5, 'دلیل رد باید حداقل ۵ کاراکتر باشد'),
})
