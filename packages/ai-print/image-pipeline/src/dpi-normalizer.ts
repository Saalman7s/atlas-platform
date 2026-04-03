import sharp from 'sharp';

export async function normalizeDpi(input: Buffer): Promise<Buffer> {
  return sharp(input)
    .withMetadata({ density: 300 })
    .toBuffer();
}
