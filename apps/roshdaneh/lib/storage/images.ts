import sharp from 'sharp'
import { readBodyWithLimit, RequestBodyTooLargeError } from '@/bonyad/lib/form-data'

export const prefixes = {
  avatar: 'avatars', logo: 'club-logos', identity: 'identity-documents',
  hosting: 'hosting-photos', mizban: 'mizban-photos', receipt: 'payment-receipts',
} as const
export type Purpose = keyof typeof prefixes
export const maxImage = 5 * 1024 * 1024
export const maxLogo = 600 * 1024
export const maxForm = maxImage + 128 * 1024
export const receiptMimes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'] as const

export class InvalidImage extends Error {
  constructor(readonly status = 422) {
    super('تصویر نامعتبر است یا حجم آن بیش از حد مجاز است.')
    this.name = 'InvalidImage'
  }
}

export async function boundedJson(request: Request, limit = maxImage) {
  try {
    const bytes = await readBodyWithLimit(request, Math.ceil(limit * 4 / 3) + 128 * 1024)
    const data = JSON.parse(new TextDecoder().decode(bytes))
    if (data && typeof data === 'object' && !Array.isArray(data)) return data
  } catch (error) {
    if (error instanceof RequestBodyTooLargeError) throw new InvalidImage(413)
  }
  throw new InvalidImage(400)
}

export function dataImage(value: unknown) {
  const match = typeof value === 'string' && /^data:image\/(jpe?g|png|webp|gif);base64,/i.exec(value)
  if (!match || typeof value !== 'string') throw new InvalidImage()
  const encoded = value.slice(match[0].length)
  if (!encoded || encoded.length > Math.ceil(maxImage / 3) * 4) throw new InvalidImage(413)
  const buffer = Buffer.from(encoded, 'base64')
  if (buffer.toString('base64') !== encoded) throw new InvalidImage()
  return { buffer, mime: 'image/' + match[1].toLowerCase().replace(/^jpg$/, 'jpeg') }
}

export async function fileImage(file: FormDataEntryValue | null) {
  if (!(file instanceof File) || !file.size || file.size > maxImage) throw new InvalidImage()
  return { buffer: Buffer.from(await file.arrayBuffer()), mime: file.type }
}

export type ImageInput = { buffer: Buffer; mime: string }

export async function validateImage(purpose: Purpose, image: ImageInput, preserve = false): Promise<ImageInput> {
  const { buffer, mime } = image
  const limit = purpose === 'logo' ? maxLogo : maxImage
  if (buffer.length > limit) throw new InvalidImage(413)
  if (!buffer.length || !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(mime)
    || (mime === 'image/gif' && purpose !== 'logo')
    || ((purpose === 'hosting' || purpose === 'mizban') && mime !== 'image/jpeg')) throw new InvalidImage()
  try {
    // Decode within a pixel budget. Never select a decoder from a client-supplied filename.
    const decoder = sharp(buffer, { limitInputPixels: 32_000_000, failOn: 'error' })
    const meta = await decoder.metadata()
    if ('image/' + meta.format !== mime || !meta.width || !meta.height) throw new InvalidImage()
    if (!preserve && (purpose === 'avatar' || purpose === 'logo')) {
      const resized = await decoder.rotate().resize(512, 512, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 84 }).toBuffer()
      if (resized.length > limit) throw new InvalidImage(413)
      return { buffer: resized, mime: 'image/webp' }
    }
    await decoder.resize(1, 1).raw().toBuffer()
    return image
  } catch (error) {
    if (error instanceof InvalidImage) throw error
    throw new InvalidImage()
  }
}

function matchesMagic(buffer: Buffer, mime: string) {
  if (mime === 'application/pdf') return buffer.length >= 5 && buffer.subarray(0, 5).toString('ascii') === '%PDF-'
  if (mime === 'image/jpeg') return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff
  if (mime === 'image/png') return buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  if (mime === 'image/webp') return buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP'
  return false
}

/** Validate a private payment receipt. Images are decoded and kept at original evidence quality. */
export async function validateReceipt(image: ImageInput): Promise<ImageInput> {
  const { buffer, mime } = image
  if (!buffer.length || buffer.length > maxImage) throw new InvalidImage(buffer.length > maxImage ? 413 : 422)
  if (!(receiptMimes as readonly string[]).includes(mime) || !matchesMagic(buffer, mime)) throw new InvalidImage()
  try {
    if (mime === 'application/pdf') return image
    const decoder = sharp(buffer, { limitInputPixels: 32_000_000, failOn: 'error' })
    const meta = await decoder.metadata()
    if ('image/' + meta.format !== mime || !meta.width || !meta.height) throw new InvalidImage()
    await decoder.resize(1, 1).raw().toBuffer()
    return image
  } catch (error) {
    if (error instanceof InvalidImage) throw error
    throw new InvalidImage()
  }
}
