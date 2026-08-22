import { IsOptional, IsString } from 'class-validator';
import { PaginationQueryDto } from '../../common/pagination-query.dto';

export class CandidatesQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  search?: string;
}
