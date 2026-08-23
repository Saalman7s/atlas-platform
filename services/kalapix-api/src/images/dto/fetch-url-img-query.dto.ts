import { IsUrl } from 'class-validator';

export class FetchUrlImgQueryDto {
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  url!: string;
}
