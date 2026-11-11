import { IsOptional, IsString, MaxLength } from 'class-validator';
import { MAX_IMAGE_URL_INPUT_LENGTH } from '../../common/download-image';

export class CreateImageDto {
  @IsString()
  barcode!: string;

  /** Remote URL to fetch. Mutually exclusive with a multipart `file` field — if
   * both are supplied the uploaded file takes precedence.
   *
   * KPX-M13 correction: was `@IsUrl`, which rejected whitespace/zero-width/
   * quoted/protocol-relative input before `normalizeImageUrl` (the real
   * validator, called from `fetchImage` inside `ImagesService.create`)
   * ever ran — same bug as `FetchUrlDto`. */
  @IsOptional()
  @IsString()
  @MaxLength(MAX_IMAGE_URL_INPUT_LENGTH)
  url?: string;
}
