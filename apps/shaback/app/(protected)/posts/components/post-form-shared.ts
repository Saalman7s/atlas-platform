import type { TFunction } from 'i18next';
import type { ChannelPlatform } from '@/types';

// مشترک بین posts/create/content.tsx و posts/[id]/edit/content.tsx — بخشی از A3
export function getPlatformLabels(t: TFunction): Record<ChannelPlatform, string> {
  return {
    EITAA: t('posts.shared.platforms.eitaa'),
    BALE: t('posts.shared.platforms.bale'),
    RUBIKA: t('posts.shared.platforms.rubika'),
    SOROUSH: t('posts.shared.platforms.soroush'),
    IGAP: t('posts.shared.platforms.igap'),
    GAP: t('posts.shared.platforms.gap'),
    APARAT: t('posts.shared.platforms.aparat'),
    TELEGRAM: t('posts.shared.platforms.telegram'),
    WORDPRESS: t('posts.shared.platforms.wordpress'),
  };
}

export const platformLogos: Record<ChannelPlatform, string> = {
  EITAA: 'eitaa.svg',
  BALE: 'bale.svg',
  RUBIKA: 'rubika.svg',
  SOROUSH: 'soroush-plus.svg',
  IGAP: 'igap.svg',
  GAP: 'gap.svg',
  APARAT: 'aparat.svg',
  TELEGRAM: 'telegram.svg',
  WORDPRESS: 'wordpress.svg',
};

export interface PlatformCapability {
  canEditText: boolean;
  canEditMedia: boolean;
  canEdit: boolean;
  supportsPin: boolean;
  supportsDeleteAfterViews: boolean;
  // true فقط برای پلتفرمی که واقعاً انتشار (publish_to_*) و حذف (delete_from_*) واقعی
  // در backend/app/services/integration/social/publishers.py دارد — یعنی همان‌جایی که
  // platform_post_id واقعی برای حذف بعدی از شبکه ذخیره می‌شود.
  supportsDelete: boolean;
  // true فقط وقتی که backend واقعاً بولد/ایتالیک/آندرلاین/کد/لینک را روی کپشن رسانه
  // هم حفظ می‌کند (نه فقط روی پیام متنی خالص). طبق بررسی
  // backend/app/services/integration/social/publishers.py: ایتا با parse_mode=html
  // روی caption هم فرمت را نگه می‌دارد؛ روبیکا برای sendFile از strip_html استفاده
  // می‌کند چون metadata.meta_data_parts روی caption اصلاً پشتیبانی نمی‌شود.
  preservesFormattingOnMediaCaption: boolean;
}

// توجه: pin و supportsDeleteAfterViews فقط برای پلتفرمی true است که scheduler_service.py
// واقعاً آن قابلیت را به API پلتفرم پاس می‌دهد — نه یک آرزو/برنامه آینده. در حال حاضر (بررسی
// backend/app/services/scheduler_service.py) فقط _publish_to_eitaa واقعاً pin و
// viewCountForDelete را ست می‌کند؛ بقیه پلتفرم‌ها (حتی وقتی متد اتصال دارند) این دو را
// دریافت یا اعمال نمی‌کنند.
export const platformCapabilities: Partial<Record<ChannelPlatform, PlatformCapability>> = {
  EITAA: { canEditText: false, canEditMedia: false, canEdit: false, supportsPin: true, supportsDeleteAfterViews: true, supportsDelete: true, preservesFormattingOnMediaCaption: true },
  TELEGRAM: { canEditText: true, canEditMedia: true, canEdit: true, supportsPin: false, supportsDeleteAfterViews: false, supportsDelete: false, preservesFormattingOnMediaCaption: true },
  BALE: { canEditText: true, canEditMedia: false, canEdit: true, supportsPin: false, supportsDeleteAfterViews: false, supportsDelete: false, preservesFormattingOnMediaCaption: true },
  // RUBIKA supportsDelete: confirmed live 2026-09-10 (deleteMessage genuinely
  // removes the message given the correct chat_id — see API_REFERENCE.md).
  // supportsPin stays false: the Bot API has no pin method, and the only
  // known workaround (automating the shared logged-in web account, like the
  // view-count scraper does) is blocked because that account's channel_guid
  // discovery only works for public channels — see "Pin پیام" in
  // docs/integrations/rubika/API_REFERENCE.md.
  RUBIKA: { canEditText: true, canEditMedia: false, canEdit: true, supportsPin: false, supportsDeleteAfterViews: false, supportsDelete: true, preservesFormattingOnMediaCaption: false },
  SOROUSH: { canEditText: true, canEditMedia: true, canEdit: true, supportsPin: false, supportsDeleteAfterViews: false, supportsDelete: false, preservesFormattingOnMediaCaption: true },
  IGAP: { canEditText: true, canEditMedia: true, canEdit: true, supportsPin: false, supportsDeleteAfterViews: false, supportsDelete: false, preservesFormattingOnMediaCaption: true },
  GAP: { canEditText: true, canEditMedia: true, canEdit: true, supportsPin: false, supportsDeleteAfterViews: false, supportsDelete: false, preservesFormattingOnMediaCaption: true },
  APARAT: { canEditText: true, canEditMedia: true, canEdit: true, supportsPin: false, supportsDeleteAfterViews: false, supportsDelete: false, preservesFormattingOnMediaCaption: true },
  WORDPRESS: { canEditText: true, canEditMedia: true, canEdit: true, supportsPin: false, supportsDeleteAfterViews: false, supportsDelete: false, preservesFormattingOnMediaCaption: true },
};

// تگ‌هایی که در HTML خروجی RichTextEditor نشانه‌ی فرمت‌بندی واقعی‌اند (نه فقط ساختار
// پاراگراف/خط). برای هشدار «فرمت‌بندی روی این پلتفرم حذف می‌شود» استفاده می‌شود.
const RICH_FORMATTING_TAG_PATTERN = /<\s*(b|strong|i|em|u|code|a)[\s>]/i;

export const hasRichFormatting = (html?: string | null): boolean => {
  if (!html) return false;
  return RICH_FORMATTING_TAG_PATTERN.test(html);
};

export interface CategoryOption {
  id: string;
  name: string;
  color?: string | null;
  chain_replies?: boolean;
}

export type MediaItemStatus = 'pending' | 'uploading' | 'uploaded' | 'error';

export type MediaItem = {
  id: string;
  file: File;
  preview: string;
  status: MediaItemStatus;
  url: string;
  progress: number;
  error?: string;
};

export const DEFAULT_MEDIA_TYPES = {
  'image/jpeg': { maxSize: 10 * 1024 * 1024, label: 'JPG' },
  'image/png': { maxSize: 10 * 1024 * 1024, label: 'PNG' },
  'image/webp': { maxSize: 10 * 1024 * 1024, label: 'WEBP' },
  'video/mp4': { maxSize: 200 * 1024 * 1024, label: 'MP4' },
  'video/quicktime': { maxSize: 200 * 1024 * 1024, label: 'MOV' },
  'video/x-matroska': { maxSize: 200 * 1024 * 1024, label: 'MKV' },
  'audio/mpeg': { maxSize: 50 * 1024 * 1024, label: 'MP3' },
  'audio/mp4': { maxSize: 50 * 1024 * 1024, label: 'M4A' },
  'audio/wav': { maxSize: 50 * 1024 * 1024, label: 'WAV' },
  'application/zip': { maxSize: 200 * 1024 * 1024, label: 'ZIP' },
  'application/x-zip-compressed': { maxSize: 200 * 1024 * 1024, label: 'ZIP' },
  'application/x-7z-compressed': { maxSize: 200 * 1024 * 1024, label: '7Z' },
  'application/pdf': { maxSize: 50 * 1024 * 1024, label: 'PDF' },
};

export const resolveMaxSize = (
  type: string,
  types: Record<string, { maxSize: number }>,
) => types[type]?.maxSize ?? 10 * 1024 * 1024;

export const getMediaKind = (type: string) => {
  if (type.startsWith('image/')) return 'image';
  if (type.startsWith('video/')) return 'video';
  if (type.startsWith('audio/')) return 'audio';
  if (type.includes('zip') || type.includes('7z') || type.includes('rar'))
    return 'archive';
  if (type === 'application/pdf') return 'document';
  return 'file';
};

export const normalizeHashtags = (value?: string) => {
  if (!value) return undefined;
  const tags = value
    .split(/[,،]/)
    .map((tag) => tag.trim().replace(/^#/, ''))
    .filter(Boolean);
  return tags.length > 0 ? tags : undefined;
};

// یک نام (کانال/دسته‌بندی) را به یک هشتگ معتبر تبدیل می‌کند: حذف کاراکترهای
// غیرمجاز، تبدیل فاصله به آندرلاین — سازگار با Hashtag.tag در بک‌اند (حداکثر ۵۰ کاراکتر).
// بدون فلگ 'u'/\p{} (tsconfig target=es5) — بازه‌های یونیکد فارسی/عربی با \uXXXX صریح نوشته
// شده‌اند (عربی U+0600-06FF، ملحقات عربی U+0750-077F، اشکال عرضی فارسی/عربی
// U+FB50-FDFF و U+FE70-FEFF) به‌علاوه \w برای حروف/ارقام لاتین.
const NON_HASHTAG_CHAR = new RegExp(
  '[^\\w\\s\\u0600-\\u06FF\\u0750-\\u077F\\uFB50-\\uFDFF\\uFE70-\\uFEFF]',
  'g',
);

export const deriveHashtagFromName = (name?: string | null): string | undefined => {
  if (!name) return undefined;
  const cleaned = name
    .trim()
    .replace(NON_HASHTAG_CHAR, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 50);
  return cleaned || undefined;
};

// یک هشتگ جدید را (بدون تکرار) به مقدار فعلی فیلد هشتگ‌ها اضافه می‌کند —
// جداکننده «، » مطابق با placeholder فیلد هشتگ‌ها.
export const addHashtagToValue = (current: string | undefined, tag: string): string => {
  const clean = tag.trim().replace(/^#/, '');
  if (!clean) return current || '';
  const existing = normalizeHashtags(current) || [];
  if (existing.some((t) => t.toLowerCase() === clean.toLowerCase())) return current || '';
  return existing.length > 0 ? `${existing.join('، ')}، ${clean}` : clean;
};

export const buildPostContent = (title: string | undefined, content: string) => {
  const cleanTitle = title?.trim();
  const cleanContent = content.trim();
  if (cleanTitle) {
    const titleBlock = `<p><strong>${cleanTitle}</strong></p>`;
    return cleanContent ? `${titleBlock}${cleanContent}` : titleBlock;
  }
  return cleanContent;
};
