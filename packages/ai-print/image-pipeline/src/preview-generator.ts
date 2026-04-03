import sharp from 'sharp';
import { applyWatermark } from './watermark';

export async function generatePreview(
  original: Buffer,
  tenantName: string,
): Promise<Buffer> {
  const resized = await sharp(original)
    .resize({ width: 800, withoutEnlargement: true })
    .jpeg({ quality: 80 })
    .toBuffer();

  const withWatermark = await applyWatermark(resized, {
    tenantName,
    opacity: 0.3,
    tileSize: 200,
    angle: 30,
  });

  return sharp(withWatermark).jpeg({ quality: 75 }).toBuffer();
}
