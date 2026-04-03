import sharp from 'sharp';

export type WatermarkOptions = {
  tenantName: string;
  opacity?: number;
  tileSize?: number;
  angle?: number;
};

export async function applyWatermark(
  input: Buffer,
  options: WatermarkOptions,
): Promise<Buffer> {
  const image = sharp(input);
  const metadata = await image.metadata();
  const width = metadata.width ?? 800;
  const height = metadata.height ?? 800;
  const opacity = options.opacity ?? 0.3;
  const tileSize = options.tileSize ?? 200;
  const angle = options.angle ?? 30;

  const tileSvg = `
  <svg width="${tileSize}" height="${tileSize}" xmlns="http://www.w3.org/2000/svg">
    <g transform="rotate(${angle}, ${tileSize / 2}, ${tileSize / 2})">
      <text x="${tileSize / 2}" y="${tileSize / 2}" text-anchor="middle"
        fill="rgba(255,255,255,${opacity})"
        font-family="Vazir, sans-serif"
        font-size="20">
        ${escapeXml(options.tenantName)}
      </text>
    </g>
  </svg>`;

  const repeatedSvg = `
  <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <pattern id="wm" width="${tileSize}" height="${tileSize}" patternUnits="userSpaceOnUse">
        ${tileSvg}
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#wm)" />
  </svg>`;

  return image
    .composite([{ input: Buffer.from(repeatedSvg), blend: 'over' }])
    .jpeg({ quality: 90 })
    .toBuffer();
}

function escapeXml(input: string): string {
  return input
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}
