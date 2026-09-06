/**
 * One-off loader for phase 2 (docs/aatilis-panel/plans/AI_SITE_BUILDER.md §9,
 * "بارگذاری قالب"): packages the arka-corporate template's page/site JSON
 * into a single bundle, uploads it to MinIO via @atlas/s3, and upserts the
 * corresponding `SiteTemplate` row. Run manually (not part of the package
 * build/test), same spirit as scripts/extract-arka-template.mjs:
 *
 *   pnpm --filter @aatilis/ai-site seed:arka-template
 *
 * Requires: AATILIS_DATABASE_URL (Postgres) and S3_* / AATILIS_SITE_TEMPLATES_BUCKET
 * (MinIO) in the environment.
 */
import 'dotenv/config';
import { createS3Service } from '@atlas/s3';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/aatilis-client';

import { ARKA_PAGE_TEMPLATES, ARKA_SITE_TEMPLATES, arkaCorporateManifest } from '../src/templates/arka-corporate/manifest';
import { SITE_TEMPLATES_BUCKET, templateStorageKey } from '../src/storage';

async function main() {
  const bundle = {
    manifest: arkaCorporateManifest,
    pages: ARKA_PAGE_TEMPLATES,
    site: ARKA_SITE_TEMPLATES,
  };
  const storageKey = templateStorageKey(arkaCorporateManifest.slug);

  console.log(`📦 Uploading ${arkaCorporateManifest.slug} bundle to MinIO: ${SITE_TEMPLATES_BUCKET}/${storageKey}`);
  const s3 = createS3Service();
  const json = JSON.stringify(bundle);
  await s3.upload({
    bucket: SITE_TEMPLATES_BUCKET,
    fileName: storageKey,
    file: Buffer.from(json, 'utf8'),
    contentType: 'application/json',
  });
  console.log(`✅ Uploaded (${(json.length / 1024).toFixed(0)} KB)`);

  const adapter = new PrismaPg({ connectionString: process.env.AATILIS_DATABASE_URL });
  const db = new PrismaClient({ adapter });
  try {
    await db.siteTemplate.upsert({
      where: { slug: arkaCorporateManifest.slug },
      update: {
        name: arkaCorporateManifest.name,
        businessTypes: arkaCorporateManifest.businessTypes,
        themeSlug: arkaCorporateManifest.themeSlug,
        requiredPlugins: arkaCorporateManifest.requiredPlugins,
        storageKey,
        isActive: true,
      },
      create: {
        slug: arkaCorporateManifest.slug,
        name: arkaCorporateManifest.name,
        businessTypes: arkaCorporateManifest.businessTypes,
        themeSlug: arkaCorporateManifest.themeSlug,
        requiredPlugins: arkaCorporateManifest.requiredPlugins,
        storageKey,
      },
    });
    console.log(`✅ SiteTemplate row upserted: ${arkaCorporateManifest.slug}`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
