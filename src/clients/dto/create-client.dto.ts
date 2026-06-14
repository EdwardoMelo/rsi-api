import { IsInt, IsOptional, IsString, Min, MinLength } from 'class-validator';

export class CreateClientDto {
  @IsString()
  @MinLength(1)
  name: string;

  @IsString()
  @MinLength(1)
  image: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}
