import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString } from 'class-validator';
import { PaginationQueryDto } from '../../common/pagination-query.dto';
import { toBoolean } from '../../common/to-boolean';

export class ProductsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  search?: string;

  /** When `false`, return only products with no non-duplicate Image row
   * for the same barcode + tenantId (live on WooCommerce only).
   */
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  hasImage?: boolean;

  /**
   * Optional site domain filter for the missing-image worklist (`hasImage=false`).
   * When supplied, restricts results to products that have a `store_products` row
   * on the site whose `domain` matches this value (e.g. `o2-market.ir`).
   * Ignored when `hasImage` is not `false`.
   *
   * KPX-M8-1 / تصمیم سعید ۱۴۰۵/۰۷/۳۰: Oxygen filter برای فهرست کار اپراتور.
   */
  @IsOptional()
  @IsString()
  store?: string;
}
