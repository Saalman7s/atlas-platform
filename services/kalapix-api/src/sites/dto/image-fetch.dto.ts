import { Type } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, Min } from 'class-validator';

export class ImageFetchDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  maxProducts?: number = 0;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  force?: boolean = false;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  iranianOnly?: boolean = false;
}
