import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { AiService } from './ai.service.js';
import { ParseStudentDto } from './dto/parse-student.dto.js';

@UseGuards(JwtAuthGuard)
@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('parse-student')
  parseStudent(@Body() dto: ParseStudentDto) {
    return this.aiService.parseStudent(dto.text);
  }
}
