import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ScraperSessionsService } from './scraper-sessions.service';
import { ReseedSessionDto } from './dto/reseed-session.dto';

/**
 * Admin surface for `@atlas/scraper`'s `SessionStore` — replaces Python's
 * host-mounted `cookies.sqlite` (`_load_firefox_cookies()`) with an
 * explicit reset/reseed flow: export cookies from a human-solved
 * login/captcha, POST them here, and the worker's fetchers pick them up on
 * their next run. Never returns the encrypted cookie blob itself.
 */
@Controller('api/v1/scraper-sessions')
export class ScraperSessionsController {
  constructor(private readonly service: ScraperSessionsService) {}

  @Get()
  async list() {
    return this.service.list();
  }

  @Post(':domain')
  async reseed(@Param('domain') domain: string, @Body() dto: ReseedSessionDto) {
    return this.service.reseed(domain, dto.cookies);
  }

  @Post(':domain/reset')
  async reset(@Param('domain') domain: string) {
    return this.service.reset(domain);
  }
}
