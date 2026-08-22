import { Type } from 'class-transformer';
import { IsBoolean, IsIn, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../common/pagination-query.dto';

export class ImagesQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn(['local', 'google', 'snapp'])
  source?: 'local' | 'google' | 'snapp';

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  verified?: boolean;
}
