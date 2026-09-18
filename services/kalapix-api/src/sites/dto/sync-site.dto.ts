import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayUnique, IsInt, IsOptional, IsPositive, Min } from 'class-validator';

/**
 * Optional narrowing for POST /sites/:id/sync (see docs/kalapix/ACCEPTANCE_TESTS.md's
 * "⛔ مسدودکنندهٔ فنی" section). Omitting `storeProductIds` keeps the
 * existing full-site fan-out behavior exactly as-is; passing it enqueues
 * only those store_products, bypassing the status filter entirely. The
 * 100-id cap keeps this from silently becoming a mass sync.
 */
export class SyncSiteDto {
  @IsOptional()
  @ArrayMaxSize(100)
  @ArrayUnique()
  @IsInt({ each: true })
  @IsPositive({ each: true })
  storeProductIds?: number[];

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  slot?: number;
}
