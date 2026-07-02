import sharp from 'sharp';

export async function rasterizeSvg(svg: Buffer): Promise<Buffer> {
  return sharp(svg).png().toBuffer();
}
