import { Type } from 'class-transformer';
import { IsInt, IsOptional, Min } from 'class-validator';

export class LimitDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  limit?: number = 0;
}
