import { IsEmail, IsInt, IsString, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateStudentDto {
  @IsString()
  nim: string;

  @IsString()
  name: string;

  @IsString()
  studyProgram: string;

  @Type(() => Number)
  @IsInt()
  @Min(2000)
  @Max(2099)
  entryYear: number;

  @IsEmail()
  email: string;
}
