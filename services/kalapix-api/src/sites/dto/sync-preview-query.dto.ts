import { Type } from 'class-transformer';
import { IsInt, IsOptional, Min } from 'class-validator';

/** Query params for GET /sites/:id/sync/preview — see SitesService.previewSiteSync. */
export class SyncPreviewQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  slot?: number;
}
