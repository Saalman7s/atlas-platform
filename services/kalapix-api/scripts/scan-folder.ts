/**
 * فاز ۶ — پورت scan_folder() از scanner.py: اسکن ایمن یک پوشه‌ی دلخواه از
 * تصاویر و import آن‌ها. این اسکریپت (نه job صف) اجرا می‌شود چون به مسیر
 * فایل روی هاست نیاز دارد — کانتینر kalapix-worker آن را mount نمی‌کند
 * (همان محدودیتی که phase ۱/۲ را هم به اسکریپت host-side سوق داد، نه صف).
 * برخلاف پایتون که فقط filepath را در images ثبت می‌کرد، اینجا فایل مستقیم
 * به MinIO هم آپلود می‌شود (چون بقیه‌ی pipeline — optimize/sync — از
 * storageKey می‌خوانند، نه دیسک) و sha256 به‌جای MD5 پایتون استفاده می‌شود
 * (فیلد دیتابیس sha256Hash است، طبق پاک‌سازی فاز ۱).
 *
 * اجرا:
 *   KALAPIX_DATABASE_URL="postgresql://atlas:atlas@localhost:5432/kalapix_db" \
 *   pnpm --filter @atlas/kalapix-api scan:folder -- /path/to/folder [--version=custom] [--dry-run]
 */

import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/kalapix-client';
import { S3Service } from '@atlas/s3';
import { getImageInfo } from '@atlas/images';
import { createReadStream, existsSync } from 'fs';
import { extname, basename, dirname } from 'path';
import { readdirSync, statSync } from 'fs';
import 'dotenv/config';

const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.bmp', '.gif', '.tiff', '.tif']);
const BUCKET = 'kalapix-images';

const DB_URL = process.env['KALAPIX_DATABASE_URL'];
if (!DB_URL) {
  console.error('خطا: KALAPIX_DATABASE_URL تنظیم نشده است.');
  process.exit(1);
}

const args = process.argv.slice(2);
const folderArg = args.find((a) => !a.startsWith('--'));
const versionLabel = args.find((a) => a.startsWith('--version='))?.split('=')[1] ?? 'custom';
const dryRun = args.includes('--dry-run');

if (!folderArg) {
  console.error('استفاده: scan:folder -- /path/to/folder [--version=custom] [--dry-run]');
  process.exit(1);
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: DB_URL }) });
const s3 = new S3Service({
  endPoint: process.env['MINIO_ENDPOINT'] ?? 'localhost',
  port: parseInt(process.env['MINIO_PORT'] ?? '9000', 10),
  useSSL: process.env['MINIO_USE_SSL'] === 'true',
  accessKey: process.env['MINIO_ACCESS_KEY'] ?? 'minioadmin',
  secretKey: process.env['MINIO_SECRET_KEY'] ?? 'minioadmin',
});

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = `${dir}/${entry}`;
    const stat = statSync(full);
    if (stat.isDirectory()) out.push(...walk(full));
    else if (IMAGE_EXTENSIONS.has(extname(entry).toLowerCase())) out.push(full);
  }
  return out;
}

function extractBarcode(stem: string): string {
  const m = /^(\d+)/.exec(stem.trim());
  return m ? m[1]! : '';
}

function mimeFromExt(ext: string): string {
  const map: Record<string, string> = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.bmp': 'image/bmp',
  };
  return map[ext.toLowerCase()] ?? 'application/octet-stream';
}

async function main() {
  if (!existsSync(folderArg!)) {
    console.error(`❌ پوشه وجود ندارد: ${folderArg}`);
    process.exit(1);
  }

  const files = walk(folderArg!).sort();
  console.log(`\n🔍 scan_folder: ${folderArg} (${files.length} فایل) dry_run=${dryRun}`);

  const existingPaths = new Set((await prisma.image.findMany({ select: { filepath: true } })).map((r) => r.filepath));
  const existingByHash = new Map(
    (await prisma.image.findMany({ where: { sha256Hash: { not: '' } }, select: { id: true, sha256Hash: true } })).map((r) => [
      r.sha256Hash,
      r.id,
    ]),
  );
  const productIdByBarcode = new Map(
    (await prisma.product.findMany({ where: { isDuplicate: false }, select: { id: true, barcode: true } })).map((p) => [
      p.barcode,
      p.id,
    ]),
  );

  const stats = { skippedPath: 0, skippedHash: 0, newImage: 0, newMatch: 0, noBarcode: 0, errors: 0 };
  const seenHashes = new Map<string, number>();

  for (const [idx, filePath] of files.entries()) {
    if (existingPaths.has(filePath)) {
      stats.skippedPath++;
      continue;
    }

    let info: { sha256: string; width: number; height: number };
    let fileSize: number;
    const barcode = extractBarcode(basename(filePath, extname(filePath)));
    const ext = extname(filePath).toLowerCase();
    const folder = dirname(filePath);
    const category = folder.toLowerCase().includes('/pic') ? basename(dirname(folder)) : basename(folder);

    try {
      info = await getImageInfo(filePath);
      fileSize = statSync(filePath).size;
    } catch {
      stats.errors++;
      continue;
    }

    const originalId = existingByHash.get(info.sha256) ?? seenHashes.get(info.sha256);
    if (info.sha256 && originalId) {
      stats.skippedHash++;
      if (!dryRun) {
        await prisma.image.create({
          data: {
            filename: basename(filePath),
            filepath: filePath,
            folder,
            version: versionLabel,
            category,
            fileSize,
            sha256Hash: info.sha256,
            width: info.width,
            height: info.height,
            extension: ext,
            barcode,
            source: 'local',
            verified: false,
            isDuplicate: true,
            duplicateOf: originalId,
          },
        });
      }
      continue;
    }

    let imageId = -1;
    if (!dryRun) {
      const storageKey = `${barcode || 'unknown'}/${Date.now()}-${basename(filePath)}`;
      await s3.upload({ bucket: BUCKET, fileName: storageKey, file: createReadStream(filePath), contentType: mimeFromExt(ext) });
      const created = await prisma.image.create({
        data: {
          filename: basename(filePath),
          filepath: filePath,
          storageKey,
          folder,
          version: versionLabel,
          category,
          fileSize,
          sha256Hash: info.sha256,
          width: info.width,
          height: info.height,
          extension: ext,
          barcode,
          source: 'local',
          verified: true,
          isDuplicate: false,
        },
      });
      imageId = created.id;
    }

    stats.newImage++;
    existingPaths.add(filePath);
    if (info.sha256) {
      existingByHash.set(info.sha256, imageId);
      seenHashes.set(info.sha256, imageId);
    }

    if (barcode && productIdByBarcode.has(barcode)) {
      const productId = productIdByBarcode.get(barcode)!;
      if (!dryRun && imageId > 0) {
        const maxSlot = await prisma.match.aggregate({ where: { productId }, _max: { slot: true } });
        await prisma.match.upsert({
          where: { productId_imageId: { productId, imageId } },
          create: { productId, imageId, method: 'barcode_filename', confidence: 1.0, slot: (maxSlot._max.slot ?? 0) + 1 },
          update: {},
        });
      }
      stats.newMatch++;
    } else if (!barcode) {
      stats.noBarcode++;
    }

    if ((idx + 1) % 500 === 0) {
      console.log(`  [${idx + 1}/${files.length}] new=${stats.newImage} dup=${stats.skippedHash} match=${stats.newMatch}`);
    }
  }

  console.log(
    `✅ scan_folder نتیجه: new=${stats.newImage} dup=${stats.skippedHash} match=${stats.newMatch} no_barcode=${stats.noBarcode} err=${stats.errors}`,
  );
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
