import { IsInt, IsOptional, IsString, Min, MinLength } from 'class-validator';

export class CreateFeedbackDto {
  @IsString()
  @MinLength(1)
  name: string;

  @IsOptional()
  @IsString()
  company?: string;

  @IsString()
  @MinLength(1)
  description: string;

  @IsString()
  @MinLength(1)
  image: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}
