// نگاشت پسوند فایل به Content-Type — مصرف مشترک بین app/api/files/[...path] و
// app/api/public/files/[...path] (هر دو الگویشان از apps/etebar/app/api/files
// کپی شده، رجوع به کامنت Source بالای هر فایل)؛ اینجا یک‌بار تعریف شده تا این
// نگاشت بین آن دو route وکیل‌یار تکرار نشود (رجوع به یادداشت DRY پلتفرم).
const CONTENT_TYPE_BY_EXT: Record<string, string> = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml',
}

export function fileContentType(fileName: string): string {
  const ext = fileName.split('.').pop()?.toLowerCase()
  return CONTENT_TYPE_BY_EXT[ext || ''] || 'application/octet-stream'
}
