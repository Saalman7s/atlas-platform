import { IsIn, IsOptional, IsString } from 'class-validator';

export class UpdateSiteDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  domain?: string;

  @IsOptional()
  @IsString()
  wpUrl?: string;

  @IsOptional()
  @IsString()
  wcKey?: string;

  @IsOptional()
  @IsString()
  wcSecret?: string;

  @IsOptional()
  @IsString()
  wpUser?: string;

  @IsOptional()
  @IsString()
  wpAppPassword?: string;

  @IsOptional()
  @IsIn(['code', 'barcode'])
  skuSource?: string;
}
