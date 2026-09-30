import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString } from 'class-validator';
import { PaginationQueryDto } from '../../common/pagination-query.dto';

export class ProductsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  search?: string;

  /** When `false`, return only products with no non-duplicate Image row
   * for the same barcode + tenantId (live on WooCommerce only).
   *
   * Uses `@Transform` rather than `@Type(() => Boolean)` because
   * `Boolean("false")` returns `true` in JavaScript — query strings are
   * always strings, so a custom transform is needed to map "false" → false.
   */
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => {
    if (value === 'false' || value === '0' || value === false) return false;
    if (value === 'true' || value === '1' || value === true) return true;
    return undefined;
  })
  @IsBoolean()
  hasImage?: boolean;
}
