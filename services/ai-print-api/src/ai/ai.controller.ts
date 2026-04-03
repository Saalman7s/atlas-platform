import { Controller, Get } from '@nestjs/common';

@Controller('api/v1/ai')
export class AiController {
  @Get('health')
  health(): { ok: boolean; providers: string[] } {
    return {
      ok: true,
      providers: ['openai', 'gemini', 'gapgpt'],
    };
  }
}
