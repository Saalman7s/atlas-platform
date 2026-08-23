import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateSiteDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsString()
  @IsNotEmpty()
  domain!: string;

  @IsString()
  @IsNotEmpty()
  wpUrl!: string;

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
