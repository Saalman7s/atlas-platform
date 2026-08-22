import { createHash } from 'crypto';

export interface DownloadedImage {
  buffer: Buffer;
  extension: string;
  sha256Hash: string;
}

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp']);

/** Downloads a remote image URL and returns its bytes — mirrors the Python
 * approve_candidates()/confirm_and_download() fetch behavior (8MB cap,
 * jpg fallback extension). Returns null on any failure so callers can
 * skip that slot rather than throwing. */
export async function downloadImage(url: string): Promise<DownloadedImage | null> {
  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; KalaPix/3)' },
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) return null;

    const arrayBuffer = await response.arrayBuffer();
    if (arrayBuffer.byteLength === 0) return null;
    const buffer = Buffer.from(arrayBuffer.slice(0, MAX_IMAGE_BYTES));

    let extension = (url.split('?')[0]?.split('.').pop() ?? 'jpg').toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(extension)) extension = 'jpg';

    const sha256Hash = createHash('sha256').update(buffer).digest('hex');
    return { buffer, extension, sha256Hash };
  } catch {
    return null;
  }
}
