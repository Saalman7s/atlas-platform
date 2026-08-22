import { IsNotEmpty, IsString } from 'class-validator';

export class BarcodeDto {
  @IsString()
  @IsNotEmpty()
  barcode!: string;
}
