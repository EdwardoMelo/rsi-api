import { IsInt, IsOptional, IsString, Min, MinLength } from 'class-validator';

export class UpdateFeedbackDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  name?: string;

  @IsOptional()
  @IsString()
  company?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  description?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  image?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}
