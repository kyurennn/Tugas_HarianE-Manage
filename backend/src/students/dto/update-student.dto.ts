import { IsEmail, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateStudentDto {
  @IsOptional()
  @IsString()
  nim?: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  studyProgram?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  @Max(2099)
  entryYear?: number;

  @IsOptional()
  @IsEmail()
  email?: string;
}
