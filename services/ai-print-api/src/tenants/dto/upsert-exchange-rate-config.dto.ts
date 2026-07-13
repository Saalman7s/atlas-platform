import { IsOptional, IsString } from 'class-validator';

export class UpsertExchangeRateConfigDto {
  /** Full endpoint URL. Required to enable a tenant-specific override. */
  @IsOptional()
  @IsString()
  apiUrl?: string;

  /**
   * Plain API key/token — the common case. Sent as `Authorization: Bearer <apiKey>`
   * unless apiHeader below overrides it with a raw custom header.
   */
  @IsOptional()
  @IsString()
  apiKey?: string;

  /**
   * Advanced/escape hatch: full raw header, format "Name: Value" (e.g. for
   * vendors that don't use a Bearer Authorization header). Wins over apiKey
   * when both are present.
   */
  @IsOptional()
  @IsString()
  apiHeader?: string;

  /** Dot-path into the API's JSON response where the numeric Toman rate lives. */
  @IsOptional()
  @IsString()
  jsonPath?: string;
}
