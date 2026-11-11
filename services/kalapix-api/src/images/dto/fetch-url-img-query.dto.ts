import { IsString, MaxLength } from 'class-validator';
import { MAX_IMAGE_URL_INPUT_LENGTH } from '../../common/download-image';

// KPX-M13 correction: same reasoning as `fetch-url.dto.ts` — `@IsUrl`
// rejected whitespace/zero-width/quoted/protocol-relative input before
// `normalizeImageUrl` ever ran. This is a query param (`GET
// /fetch-url-img?url=...`), so it is already URL-decoded by Express by the
// time class-validator sees it.
export class FetchUrlImgQueryDto {
  @IsString()
  @MaxLength(MAX_IMAGE_URL_INPUT_LENGTH)
  url!: string;
}
