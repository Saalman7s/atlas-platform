import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, Min } from 'class-validator';
import { toBoolean } from '../../common/to-boolean';

export class ImageFetchDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  maxProducts?: number = 0;

  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  force?: boolean = false;

  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  iranianOnly?: boolean = false;
}
