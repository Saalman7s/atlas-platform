import { IsOptional, IsString, IsUrl } from 'class-validator';

export class CreateImageDto {
  @IsString()
  barcode!: string;

  /** Remote URL to fetch. Mutually exclusive with a multipart `file` field — if
   * both are supplied the uploaded file takes precedence. */
  @IsOptional()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  url?: string;
}
