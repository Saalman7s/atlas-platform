/**
 * One-off data migration for S4-1: encrypts any TenantProviderConfig.apiKey
 * rows still stored as plaintext (pre-encryption), in place.
 *
 * Idempotent — rows already encrypted (prefixed by ProviderKeyEncryptionService)
 * are skipped, so this can be run again safely.
 *
 * Usage (inside the ai-print-api container, so AIPP_ENCRYPTION_KEY / DB env match runtime):
 *   docker exec atlas-ai-print-api-dev bash -c \
 *     "cd /app/services/ai-print-api && npx tsx scripts/encrypt-existing-provider-keys.ts"
 */
import { PrismaClient } from '@prisma/ai-print-client';
import { ProviderKeyEncryptionService } from '../src/common/provider-key-encryption.service';

const prisma = new PrismaClient();
const encryption = new ProviderKeyEncryptionService();

async function main() {
  const configs = await prisma.tenantProviderConfig.findMany();
  let encrypted = 0;
  let skipped = 0;

  for (const config of configs) {
    if (encryption.isEncrypted(config.apiKey)) {
      skipped += 1;
      continue;
    }
    await prisma.tenantProviderConfig.update({
      where: { id: config.id },
      data: { apiKey: encryption.encrypt(config.apiKey) },
    });
    encrypted += 1;
  }

  console.log(`✅ رمزنگاری شد: ${encrypted} | از قبل رمزنگاری‌شده (رد شد): ${skipped}`);
}

main()
  .catch((err) => {
    console.error('❌ خطا در رمزنگاری کلیدهای موجود:', err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
