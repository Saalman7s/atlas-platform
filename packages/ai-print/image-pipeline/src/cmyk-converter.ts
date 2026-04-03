import sharp from 'sharp';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export async function convertToCmyk(input: Buffer): Promise<Buffer> {
  const sharpOutput = await sharp(input)
    .toColourspace('cmyk')
    .withMetadata({ density: 300 })
    .tiff({ compression: 'lzw' })
    .toBuffer();

  const metadata = await sharp(sharpOutput).metadata();
  if (metadata.space === 'cmyk') {
    return sharpOutput;
  }

  return convertToCmykWithImageMagick(input);
}

export async function validateCmykTiffOutput(input: Buffer): Promise<{
  format: string;
  colorSpace: string;
  density: number;
  hasIccProfile: boolean;
}> {
  const metadata = await sharp(input).metadata();
  const format = metadata.format ?? 'unknown';
  const colorSpace = metadata.space ?? 'unknown';
  const density = metadata.density ?? 300;
  const hasIccProfile = Boolean(metadata.icc && metadata.icc.length > 0);

  if (format !== 'tiff') {
    throw new Error(`Invalid print format: expected tiff, got ${format}`);
  }

  if (colorSpace !== 'cmyk') {
    throw new Error(`Invalid print color space: expected cmyk, got ${colorSpace}`);
  }

  if (density !== 300) {
    throw new Error(`Invalid print density: expected 300, got ${density}`);
  }

  return {
    format,
    colorSpace,
    density,
    hasIccProfile,
  };
}

async function convertToCmykWithImageMagick(input: Buffer): Promise<Buffer> {
  const tempDir = await mkdtemp(join(tmpdir(), 'aipp-cmyk-'));
  const inputPath = join(tempDir, 'input.png');
  const outputPath = join(tempDir, 'output.tiff');

  try {
    await writeFile(inputPath, input);

    await execFileAsync('convert', [
      inputPath,
      '-units',
      'PixelsPerInch',
      '-density',
      '300',
      '-colorspace',
      'CMYK',
      '-compress',
      'LZW',
      `tiff:${outputPath}`,
    ]);

    return await readFile(outputPath);
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }
}
