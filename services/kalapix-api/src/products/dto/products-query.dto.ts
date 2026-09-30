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
}
