import { IsUrl } from 'class-validator';

export class FetchUrlDto {
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  url!: string;
}
