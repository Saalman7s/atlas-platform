import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsString, ValidateNested } from 'class-validator';

class StoredCookieDto {
  @IsString()
  name!: string;

  @IsString()
  value!: string;

  @IsString()
  domain!: string;

  @IsString()
  path!: string;
}

export class ReseedSessionDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => StoredCookieDto)
  cookies!: StoredCookieDto[];
}
