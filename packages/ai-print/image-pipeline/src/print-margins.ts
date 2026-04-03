import sharp from 'sharp';

const MM_PER_INCH = 25.4;

function mmToPx(mm: number, dpi: number): number {
  return Math.round((mm / MM_PER_INCH) * dpi);
}

export async function addPrintMargins(input: Buffer): Promise<Buffer> {
  const bleedPx = mmToPx(3, 300);

  return sharp(input)
    .extend({
      top: bleedPx,
      bottom: bleedPx,
      left: bleedPx,
      right: bleedPx,
      background: { r: 255, g: 255, b: 255, alpha: 1 },
    })
    .withMetadata({ density: 300 })
    .toBuffer();
}

export function getSafeZonePx(): number {
  return mmToPx(5, 300);
}
