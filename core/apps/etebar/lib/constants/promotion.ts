export const promotionTypeLabels: Record<string, string> = {
  DIGITAL: 'دیجیتال',
  PRINT: 'چاپی',
  BROADCAST: 'رسانه‌ای',
  SOCIAL_MEDIA: 'شبکه اجتماعی',
  EVENT: 'رویداد',
  REFERRAL: 'ارجاعی',
  OTHER: 'سایر',
}

export const promotionStatusLabels: Record<string, string> = {
  DRAFT: 'پیش‌نویس',
  ACTIVE: 'فعال',
  PAUSED: 'متوقف',
  COMPLETED: 'تکمیل‌شده',
  CANCELLED: 'لغو‌شده',
}

export const promotionChannelLabels: Record<string, string> = {
  INSTAGRAM: 'اینستاگرام',
  TELEGRAM: 'تلگرام',
  WEBSITE: 'وب‌سایت',
  SMS: 'پیامک',
  EMAIL: 'ایمیل',
  BILLBOARD: 'بیلبورد',
  TV: 'تلویزیون',
  RADIO: 'رادیو',
  NEWSPAPER: 'روزنامه',
  DIRECT: 'مستقیم',
  OTHER: 'سایر',
}

export const promotionStatusVariants: Record<string, 'primary' | 'secondary' | 'success' | 'warning' | 'destructive' | 'outline' | 'info'> = {
  DRAFT: 'secondary',
  ACTIVE: 'success',
  PAUSED: 'warning',
  COMPLETED: 'primary',
  CANCELLED: 'destructive',
}

export const promotionTypeVariants: Record<string, 'primary' | 'secondary' | 'success' | 'warning' | 'destructive' | 'outline' | 'info'> = {
  DIGITAL: 'info',
  PRINT: 'secondary',
  BROADCAST: 'primary',
  SOCIAL_MEDIA: 'success',
  EVENT: 'warning',
  REFERRAL: 'outline',
  OTHER: 'secondary',
}

export const promotionChannelVariants: Record<string, 'primary' | 'secondary' | 'success' | 'warning' | 'destructive' | 'outline' | 'info'> = {
  INSTAGRAM: 'primary',
  TELEGRAM: 'info',
  WEBSITE: 'secondary',
  SMS: 'warning',
  EMAIL: 'outline',
  BILLBOARD: 'success',
  TV: 'primary',
  RADIO: 'secondary',
  NEWSPAPER: 'outline',
  DIRECT: 'success',
  OTHER: 'secondary',
}

export const PROMOTION_STATUS_TRANSITIONS: Record<string, string[]> = {
  DRAFT: ['ACTIVE'],
  ACTIVE: ['PAUSED', 'COMPLETED', 'CANCELLED'],
  PAUSED: ['ACTIVE', 'COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
}

export const PROMOTION_TYPES = ['DIGITAL', 'PRINT', 'BROADCAST', 'SOCIAL_MEDIA', 'EVENT', 'REFERRAL', 'OTHER'] as const
export const PROMOTION_STATUSES = ['DRAFT', 'ACTIVE', 'PAUSED', 'COMPLETED', 'CANCELLED'] as const
export const PROMOTION_CHANNELS = ['INSTAGRAM', 'TELEGRAM', 'WEBSITE', 'SMS', 'EMAIL', 'BILLBOARD', 'TV', 'RADIO', 'NEWSPAPER', 'DIRECT', 'OTHER'] as const
