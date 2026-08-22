import { IsInt } from 'class-validator';

export class MatchIdDto {
  @IsInt()
  matchId!: number;
}
