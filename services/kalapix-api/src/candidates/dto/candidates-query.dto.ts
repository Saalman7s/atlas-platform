import { Transform } from 'class-transformer';
import { IsArray, IsBoolean, IsOptional, IsString } from 'class-validator';
import { PaginationQueryDto } from '../../common/pagination-query.dto';
import { toBoolean } from '../../common/to-boolean';

/** `?sourceType=snapp,iranian` → `['snapp', 'iranian']`. Kept as free-form
 * strings (not an enum) on purpose — see CandidatesQueryDto.sourceType. */
export function toStringArray({ value }: { value: unknown }): unknown {
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);
  }
  return value;
}

export class CandidatesQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  search?: string;

  /**
   * چند‌انتخابی روی `image_candidates.sourceType`. عمداً `IsString({each:true})`
   * است نه `IsIn`/enum — مقادیر باید داده‌محور بمانند (`select distinct`), چون
   * منابع جدید (`shopify`، دامنه‌های کشف‌شده از `source_domains`) در راهند.
   * docs/kalapix/IMAGE_COVERAGE_STRATEGY.md بخش ۴.
   */
  @IsOptional()
  @Transform(toStringArray)
  @IsArray()
  @IsString({ each: true })
  sourceType?: string[];

  /** فقط بارکدهایی که هیچ `images` تأییدشده/غیرتکراری ندارند. */
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  noVerifiedImage?: boolean;

  /** فقط بارکدهایی که دست‌کم یک `sync_statuses` غیر از `not_in_wc` دارند
   * (از راه `store_products`) — تنها تعریف موجود «زنده روی ووکامرس». */
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  liveOnWc?: boolean;
}
