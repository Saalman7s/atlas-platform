import { prisma } from '../prisma';
import { passesDimensionGate, saveApprovedImage } from './approve-candidate';
import { searchIranianSites, downloadIranianImage } from './iranian';
import { isDuplicateAcrossBarcodes, type SeenUrls } from './iranian-core';

// Shared across the whole process lifetime (a bulk run makes thousands of
// sequential per-barcode calls) so a banner/placeholder image that resurfaces
// for an unrelated barcode later in the same run still gets caught.
const seenUrls: SeenUrls = new Map();

export type AutoApproveResult = { approved: boolean; imageId: number | null; reason: string };

/**
 * Port of `image_dispatcher.py`'s `auto_approve_from_wecobox` — despite the
 * historical name it tries every trusted direct Iranian source
 * (`searchIranianSites`: wecobox, pardismarkets, rojashop, sababeh,
 * martestan, sabad, rosheh — not only wecobox), and the first candidate
 * with acceptable dimensions is saved with `verified=true` straight away —
 * no manual QA, unlike the Google-source candidate flow. On success, every
 * other unverified/non-duplicate image for the barcode is verified too and
 * pending `ImageCandidate`s are marked approved. Shared by both the
 * image-fetch endpoint's "stage 1" and the standalone
 * wecobox-bulk-approval endpoint (see main.ts's `fetch`/`snapp` job
 * handlers).
 */
export async function autoApproveFromIranianSites(barcode: string, productName = ''): Promise<AutoApproveResult> {
  const existing = await prisma.image.findFirst({
    where: { barcode, verified: true, isDuplicate: false },
    select: { id: true },
  });
  if (existing) return { approved: false, imageId: null, reason: 'already_verified' };

  const candidates = await searchIranianSites(barcode, productName, 10);
  if (!candidates.length) return { approved: false, imageId: null, reason: 'not_found_in_direct_sources' };

  let pickedUrl: string | null = null;
  let pickedBuffer: Buffer | null = null;
  let lastReason = 'not_found_in_direct_sources';

  for (const candidate of candidates) {
    if (candidate.ambiguous) {
      lastReason = 'ambiguous_search_result';
      continue;
    }
    if (isDuplicateAcrossBarcodes(seenUrls, candidate.url, barcode)) {
      lastReason = 'duplicate_across_barcodes';
      continue;
    }
    const buffer = await downloadIranianImage(candidate.url);
    if (!buffer) {
      lastReason = 'download_failed';
      continue;
    }
    const { ok, width, height } = await passesDimensionGate(buffer);
    if (!ok) {
      lastReason = `bad_dimensions_${width}x${height}`;
      continue;
    }
    pickedUrl = candidate.url;
    pickedBuffer = buffer;
    break;
  }

  if (!pickedUrl || !pickedBuffer) return { approved: false, imageId: null, reason: lastReason };

  // ذخیره/تأیید/به‌روزرسانی sync در `approve-candidate.ts` مشترک است — همان
  // منطقی که مسیر «کاندیدای موجود از دامنهٔ trusted» هم استفاده می‌کند. قبلاً
  // اینجا inline بود و `upsertSyncStatusForBarcode` نسخهٔ دومش را داشت.
  const imageId = await saveApprovedImage(barcode, pickedUrl, pickedBuffer, 'wecobox');

  return { approved: true, imageId, reason: 'ok' };
}
