import { IsString, ValidateIf } from 'class-validator';

export class DeleteStorageDto {
  @ValidateIf((dto: DeleteStorageDto) => !dto.path)
  @IsString()
  url?: string;

  @ValidateIf((dto: DeleteStorageDto) => !dto.url)
  @IsString()
  path?: string;
}
