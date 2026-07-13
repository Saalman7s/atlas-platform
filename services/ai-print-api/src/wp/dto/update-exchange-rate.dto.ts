import { IsInt, IsOptional, IsPositive } from 'class-validator';

export class UpdateExchangeRateDto {
  /** Toman per 1 USD. Omit/null to clear the override and use the auto-fetched global rate. */
  @IsOptional()
  @IsInt()
  @IsPositive()
  rateToman?: number | null;
}
