import { IsDefined } from 'class-validator';

export class SearchImportDto {
  @IsDefined()
  data!: unknown;
}
