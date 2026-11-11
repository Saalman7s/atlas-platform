import { IsString, MaxLength } from 'class-validator';
import { MAX_IMAGE_URL_INPUT_LENGTH } from '../../common/download-image';

// KPX-M13 correction: `@IsUrl` used to run *before* the controller and
// rejected exactly the inputs the Persian error messages in
// `download-image.ts` exist for — leading/trailing whitespace, a stray
// newline, zero-width characters, wrapping quotes, protocol-relative
// `//host/x.jpg` — with a generic, English-leaning
// `{"message":["url must be a URL address"]}` that the operator never saw
// explained. `normalizeImageUrl` (called from `fetchImage`, inside the
// controller) is now the single validator for this field; the DTO only
// bounds the length so an oversized body can't reach it.
export class FetchUrlDto {
  @IsString()
  @MaxLength(MAX_IMAGE_URL_INPUT_LENGTH)
  url!: string;
}
