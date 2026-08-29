import { IsOptional, IsString } from 'class-validator';

/** Direct WC/WP credential test from the add-site form, before any site is persisted. */
export class TestConnectionDto {
  @IsString()
  wpUrl!: string;

  @IsOptional()
  @IsString()
  wcKey?: string;

  @IsOptional()
  @IsString()
  wcSecret?: string;

  @IsOptional()
  @IsString()
  wpUser?: string;

  @IsOptional()
  @IsString()
  wpAppPassword?: string;
}
