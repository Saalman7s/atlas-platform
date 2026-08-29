import { IsIn, IsOptional, IsString } from 'class-validator';

export class VerifyImageDto {
  @IsOptional()
  @IsIn(['verify', 'reject'])
  action?: 'verify' | 'reject' = 'verify';

  @IsString()
  barcode!: string;
}
