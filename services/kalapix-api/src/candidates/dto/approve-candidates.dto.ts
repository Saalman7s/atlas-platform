import { ArrayMaxSize, ArrayNotEmpty, ArrayUnique, IsInt, IsNotEmpty, IsString } from 'class-validator';

export class ApproveCandidatesDto {
  @IsString()
  @IsNotEmpty()
  barcode!: string;

  @ArrayNotEmpty()
  @ArrayMaxSize(2)
  @ArrayUnique()
  @IsInt({ each: true })
  candidateIds!: number[];
}
