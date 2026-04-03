#!/usr/bin/env node
const {
  runImagePipeline,
  validateCmykTiffOutput,
} = require('../../../packages/ai-print/image-pipeline/dist');

async function main() {
  const original = Buffer.from(`
  <svg width="1600" height="1200" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#93c5fd"/>
        <stop offset="100%" stop-color="#0ea5e9"/>
      </linearGradient>
    </defs>
    <rect width="100%" height="100%" fill="url(#bg)"/>
    <text x="80" y="150" font-size="68" fill="#ffffff">Golden Test</text>
  </svg>
  `);

  const result = await runImagePipeline({
    original,
    tenantName: 'GoldenTenant',
  });

  const printValidation = await validateCmykTiffOutput(result.printReady);

  const checks = [
    {
      name: 'preview-width<=800',
      ok: result.metadata.previewWidth <= 800,
      value: result.metadata.previewWidth,
    },
    {
      name: 'print-format-tiff',
      ok: String(printValidation.format).toLowerCase() === 'tiff',
      value: printValidation.format,
    },
    {
      name: 'print-colorspace-cmyk',
      ok: String(printValidation.colorSpace).toLowerCase() === 'cmyk',
      value: printValidation.colorSpace,
    },
    {
      name: 'dpi-300',
      ok: Number(printValidation.density) === 300,
      value: printValidation.density,
    },
    {
      name: 'safe-zone-positive',
      ok: result.metadata.safeZonePx > 0,
      value: result.metadata.safeZonePx,
    },
  ];

  const failed = checks.filter((item) => !item.ok);
  console.log(JSON.stringify({ checks }, null, 2));

  if (failed.length > 0) {
    process.exit(1);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
