import { IsNumber, IsOptional, Min } from 'class-validator';

export class UpdateMarginDto {
  /** Percent. Omit/null to clear the override and use the platform-wide env default. */
  @IsOptional()
  @IsNumber()
  @Min(0)
  marginPercent?: number | null;
}
