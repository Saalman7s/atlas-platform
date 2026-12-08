import { writeFile, mkdir, readFile } from 'fs/promises'
import path from 'path'

// Mounted as its own Docker volume (dev و prod)، جدا از دیتابیس/بکاپ‌ها؛
// نگاه کنید: docker-compose.dev.yml / docker-compose.mizban.yml (mizban_uploads).
const UPLOAD_DIR = process.env.BONYAD_HOSTING_UPLOAD_DIR || '/app/uploads/bonyad-roshd/hosting/photos'
const MAX_PHOTO_SIZE = 5 * 1024 * 1024

function parseDataUrl(dataUrl: string): Buffer {
  // فقط jpeg پذیرفته می‌شود چون کپچر دوربین همیشه با canvas.toDataURL('image/jpeg') تولید می‌شود.
  const match = /^data:image\/jpe?g;base64,(.+)$/.exec(dataUrl)
  if (!match) throw new Error('فرمت تصویر نامعتبر است')
  const buffer = Buffer.from(match[1], 'base64')
  if (buffer.length === 0 || buffer.length > MAX_PHOTO_SIZE) {
    throw new Error('حجم تصویر نامعتبر است (حداکثر ۵ مگابایت)')
  }
  return buffer
}

/** ذخیره‌ی عکس فرد؛ خروجی یک کلید نسبی است که در Person.photoUrl ذخیره می‌شود (نه یک URL عمومی). */
export async function savePersonPhoto(tenantId: string, personId: string, dataUrl: string): Promise<string> {
  const buffer = parseDataUrl(dataUrl)
  const dir = path.join(UPLOAD_DIR, tenantId)
  await mkdir(dir, { recursive: true })
  const relativeKey = `${tenantId}/${personId}.jpg`
  await writeFile(path.join(UPLOAD_DIR, relativeKey), buffer)
  return relativeKey
}

export async function readPersonPhoto(relativeKey: string): Promise<Buffer> {
  return readFile(path.join(UPLOAD_DIR, relativeKey))
}
