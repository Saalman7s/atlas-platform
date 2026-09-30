import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../common/pagination-query.dto';
import { toBoolean } from '../../common/to-boolean';

export class ImagesQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn(['local', 'google', 'snapp'])
  source?: 'local' | 'google' | 'snapp';

  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  verified?: boolean;
}
