import { Transform, Type } from 'class-transformer';
import { IsArray, IsBoolean, IsOptional, IsString } from 'class-validator';
import { toStringArray } from './candidates-query.dto';

/** همان فیلترهای CandidatesQueryDto، بدون صفحه‌بندی — برای شمارندهٔ کنار هر
 * فیلتر، مستقل از صفحهٔ فعلی فهرست (تا ورق‌زدن صفحه دوباره شمارش نکند). */
export class CandidatesFacetsQueryDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @Transform(toStringArray)
  @IsArray()
  @IsString({ each: true })
  sourceType?: string[];

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  noVerifiedImage?: boolean;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  liveOnWc?: boolean;
}
