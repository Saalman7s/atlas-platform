import { Type } from 'class-transformer';
import { IsBoolean, IsOptional, IsString } from 'class-validator';
import { PaginationQueryDto } from '../../common/pagination-query.dto';

export class ProductsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  search?: string;

  /** When `false`, return only products with no non-duplicate Image row
   * for the same barcode + tenantId. */
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  hasImage?: boolean;
}
