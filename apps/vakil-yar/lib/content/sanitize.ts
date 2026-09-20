// پاک‌سازی allow-list سمت سرور برای contentHtml (خروجی TipTap) — تنها خط دفاعی واقعی
// در برابر XSS. پاک‌سازی سمت کلاینت هیچ محافظتی نیست چون مهاجم می‌تواند مستقیم به API
// بزند (بدون اجرای هیچ کد کلاینتی)؛ به همین دلیل این تابع همیشه در post-service.ts،
// بلافاصله پیش از هر db.lawyerPost.create/update، فراخوانی می‌شود — نه در کامپوننت.
// رجوع به docs/vakil-yar/features/resume-templates-and-content.md بخش ب-۵.
import sanitizeHtml from 'sanitize-html'

// دقیقاً همان تگ‌هایی که TipTap (starter-kit + link + underline) تولید می‌کند — چیزی
// فراتر از این (script, img با onerror, style, iframe و...) هرگز رد نمی‌شود، چون
// allow-list است: هرچه در فهرست نیست حذف می‌شود، نه اینکه فقط موارد خطرناک شناخته‌شده حذف شوند.
const ALLOWED_TAGS = [
  'p', 'br', 'hr',
  'strong', 'b', 'em', 'i', 'u', 's', 'strike',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'ul', 'ol', 'li',
  'blockquote', 'code', 'pre', 'a',
]

// rel/target هم باید مجاز باشند وگرنه transformTags زیر بی‌اثر می‌ماند — sanitize-html
// بعد از transform هم attribute allow-list را روی همان تگ اعمال می‌کند.
const ALLOWED_ATTRIBUTES: sanitizeHtml.IOptions['allowedAttributes'] = {
  a: ['href', 'rel', 'target'],
}

export function sanitizePostHtml(rawHtml: string): string {
  if (!rawHtml) return ''
  return sanitizeHtml(rawHtml, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: ALLOWED_ATTRIBUTES,
    // فقط http/https/mailto — طرح‌واره‌ی javascript: (رایج‌ترین بردار XSS در href) هرگز
    // مجاز نیست، حتی اگر تگ a اجازه دارد.
    allowedSchemes: ['http', 'https', 'mailto'],
    allowProtocolRelative: false,
    // لینک‌ها همیشه با rel امن باز شوند — جلوگیری از tabnabbing، مستقل از XSS
    transformTags: {
      a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer nofollow', target: '_blank' }, true),
    },
    // هرچه در allowedTags نیست کامل حذف می‌شود (نه فقط unwrap) — رفتار پیش‌فرض کتابخانه
    // برای script/style/iframe و مشابه (nonTextTags) محتوای داخلشان را هم دور می‌ریزد.
    disallowedTagsMode: 'discard',
  })
}
