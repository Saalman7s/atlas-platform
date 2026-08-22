import { IsInt } from 'class-validator';

export class RevokeCandidateDto {
  @IsInt()
  candidateId!: number;
}
