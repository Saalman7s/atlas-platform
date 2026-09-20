// جریان تأیید مقالات وکیل — عیناً S1-E (پیش‌نویس ← ارسال ← تأیید مدیر ← انتشار)، چون
// بند ۸-۲ پیوست انطباق تبلیغاتی محتوا با مقررات کانون وکلا را روی دوش کارفرما گذاشته:
// محتوای تأییدنشده هرگز عمومی نمی‌شود. رجوع به
// docs/vakil-yar/features/resume-templates-and-content.md بخش ب و
// lib/resume/profile-service.ts (الگوی یکسان).
import { db, PostStatus, ProfileReviewAction, type Prisma } from '@/lib/db'
import { sanitizePostHtml } from './sanitize'
import { generateUniquePostSlug } from './slug'
import type { LawyerPostInput } from '@/lib/validations/post'

export class PostValidationError extends Error {}

type LawyerPost = Prisma.LawyerPostGetPayload<object>

// فیلدهای «ظاهری» فرم مقاله — coverUrl/متا فقط نمای کارت/سئو را عوض می‌کنند، محتوایی
// نیستند که مدیر باید دوباره از نظر انطباق تبلیغاتی ببیند. عنوان/خلاصه/متن اما محتوایند.
// همان قاعده‌ای که در profile-service.ts برای پروفایل رفع شد (باگ COSMETIC_PROFILE_FIELDS)
// اینجا از ابتدا رعایت شده تا آن باگ در مقالات تکرار نشود.
function hasPostContentChanged(existing: LawyerPost, input: LawyerPostInput): boolean {
  return (
    existing.title !== input.title ||
    (existing.excerpt || null) !== (input.excerpt || null) ||
    existing.contentHtml !== sanitizePostHtml(input.contentHtml)
  )
}

export async function listPostsForProfile(profileId: string) {
  return db.lawyerPost.findMany({ where: { profileId }, orderBy: { updatedAt: 'desc' } })
}

/** فقط برای مالک واقعی پروفایل — هرگز مقاله‌ی وکیل دیگری را برنمی‌گرداند */
export async function getOwnedPost(profileId: string, postId: string) {
  const post = await db.lawyerPost.findFirst({ where: { id: postId, profileId } })
  if (!post) throw new PostValidationError('مقاله یافت نشد')
  return post
}

export async function createDraftPost(tenantId: string, profileId: string, input: LawyerPostInput) {
  const slug = await generateUniquePostSlug(profileId, input.title)
  return db.lawyerPost.create({
    data: {
      tenantId,
      profileId,
      slug,
      title: input.title,
      excerpt: input.excerpt || null,
      contentHtml: sanitizePostHtml(input.contentHtml),
      coverUrl: input.coverUrl || null,
      metaTitle: input.metaTitle || null,
      metaDescription: input.metaDescription || null,
    },
  })
}

export async function updateDraftPost(profileId: string, postId: string, input: LawyerPostInput) {
  const existing = await getOwnedPost(profileId, postId)
  if (existing.status === PostStatus.SUBMITTED) {
    throw new PostValidationError('مقاله در صف بررسی است و قابل ویرایش نیست')
  }

  const titleChanged = existing.title !== input.title
  // اسلاگ فقط وقتی عنوان واقعاً عوض شود دوباره ساخته می‌شود — وگرنه هر ذخیره لینک
  // منتشرشده‌ی قبلی را می‌شکست.
  const slug = titleChanged ? await generateUniquePostSlug(profileId, input.title, existing.id) : existing.slug

  // فقط تغییر فیلدهای محتوایی باعث خروج از انتشار می‌شود (رجوع به hasPostContentChanged) —
  // تعویض صرف کاور/متا نباید مقاله‌ی ایندکس‌شده را ۴۰۴ کند.
  const willUnpublish = existing.status === PostStatus.PUBLISHED && hasPostContentChanged(existing, input)

  return db.lawyerPost.update({
    where: { id: existing.id },
    data: {
      title: input.title,
      slug,
      excerpt: input.excerpt || null,
      contentHtml: sanitizePostHtml(input.contentHtml),
      coverUrl: input.coverUrl || null,
      metaTitle: input.metaTitle || null,
      metaDescription: input.metaDescription || null,
      status: willUnpublish ? PostStatus.DRAFT : existing.status,
      publishedAt: willUnpublish ? null : existing.publishedAt,
    },
  })
}

export async function deleteDraftPost(profileId: string, postId: string) {
  const existing = await getOwnedPost(profileId, postId)
  if (existing.status !== PostStatus.DRAFT) {
    throw new PostValidationError('فقط پیش‌نویس قابل حذف است')
  }
  await db.lawyerPost.delete({ where: { id: existing.id } })
}

export async function submitPostForReview(profileId: string, postId: string) {
  const existing = await getOwnedPost(profileId, postId)
  if (existing.status === PostStatus.SUBMITTED) {
    throw new PostValidationError('مقاله از قبل در صف بررسی است')
  }
  if (!existing.title || !existing.contentHtml) {
    throw new PostValidationError('عنوان و متن مقاله الزامی است')
  }

  return db.$transaction(async (tx) => {
    const updated = await tx.lawyerPost.update({
      where: { id: existing.id },
      data: { status: PostStatus.SUBMITTED, rejectedReason: null },
    })
    await tx.postReviewLog.create({
      data: { postId: existing.id, action: ProfileReviewAction.SUBMITTED },
    })
    return updated
  })
}

export async function approvePost(postId: string, reviewerUserId: string) {
  return db.$transaction(async (tx) => {
    const updated = await tx.lawyerPost.update({
      where: { id: postId },
      data: { status: PostStatus.PUBLISHED, publishedAt: new Date(), rejectedReason: null },
    })
    await tx.postReviewLog.create({
      data: { postId, action: ProfileReviewAction.APPROVED, reviewedByUserId: reviewerUserId },
    })
    return updated
  })
}

export async function rejectPost(postId: string, reviewerUserId: string, reason: string) {
  return db.$transaction(async (tx) => {
    const updated = await tx.lawyerPost.update({
      where: { id: postId },
      data: { status: PostStatus.DRAFT, rejectedReason: reason },
    })
    await tx.postReviewLog.create({
      data: { postId, action: ProfileReviewAction.REJECTED, reason, reviewedByUserId: reviewerUserId },
    })
    return updated
  })
}
