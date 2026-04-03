import sharp from 'sharp';
import { convertToCmyk, validateCmykTiffOutput } from './cmyk-converter';
import { normalizeDpi } from './dpi-normalizer';
import { addPrintMargins, getSafeZonePx } from './print-margins';
import { generatePreview } from './preview-generator';

export type PipelineInput = {
  original: Buffer;
  tenantName: string;
};

export type PipelineOutput = {
  original: Buffer;
  preview: Buffer;
  printReady: Buffer;
  metadata: {
    safeZonePx: number;
    colorSpace: 'CMYK';
    dpi: 300;
    previewMaxWidth: 800;
    format: 'TIFF';
    iccProfile: string;
    hasEmbeddedIccProfile: boolean;
    sourceWidth: number;
    sourceHeight: number;
    previewWidth: number;
    previewHeight: number;
    printReadyWidth: number;
    printReadyHeight: number;
  };
};

export async function runImagePipeline(
  input: PipelineInput,
): Promise<PipelineOutput> {
  await validateImage(input.original);

  const preview = await generatePreview(input.original, input.tenantName);
  const dpiNormalized = await normalizeDpi(input.original);
  const withMargins = await addPrintMargins(dpiNormalized);
  const printReady = await convertToCmyk(withMargins);
  const printValidation = await validateCmykTiffOutput(printReady);
  const sourceMeta = await sharp(input.original).metadata();
  const previewMeta = await sharp(preview).metadata();
  const printMeta = await sharp(printReady).metadata();

  return {
    original: input.original,
    preview,
    printReady,
    metadata: {
      safeZonePx: getSafeZonePx(),
      colorSpace: 'CMYK',
      dpi: 300,
      previewMaxWidth: 800,
      format: 'TIFF',
      iccProfile: process.env['PRINT_ICC_PROFILE'] ?? 'embedded-or-default',
      hasEmbeddedIccProfile: printValidation.hasIccProfile,
      sourceWidth: sourceMeta.width ?? 0,
      sourceHeight: sourceMeta.height ?? 0,
      previewWidth: previewMeta.width ?? 0,
      previewHeight: previewMeta.height ?? 0,
      printReadyWidth: printMeta.width ?? 0,
      printReadyHeight: printMeta.height ?? 0,
    },
  };
}

async function validateImage(input: Buffer): Promise<void> {
  const metadata = await sharp(input).metadata();
  if (!metadata.width || !metadata.height) {
    throw new Error('Invalid image buffer');
  }

  // A3 at 300 DPI ~ 3508x4961. Keep a guardrail.
  if (metadata.width > 4961 || metadata.height > 4961) {
    throw new Error('Image exceeds A3 max dimension at 300 DPI');
  }
}
