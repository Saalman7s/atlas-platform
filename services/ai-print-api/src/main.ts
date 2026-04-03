import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { createRateLimitMiddleware } from './common/rate-limit.middleware';
import { StructuredLoggerService } from './common/structured-logger.service';
import { loadEnvironmentVariables } from './env.loader';

async function bootstrap(): Promise<void> {
  loadEnvironmentVariables();

  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });
  app.useLogger(app.get(StructuredLoggerService));
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  app.use(helmet());
  app.enableCors({
    origin: resolveCorsOrigins(),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
  });
  app.use(
    createRateLimitMiddleware({
      windowMs: Number(process.env['RATE_LIMIT_WINDOW_MS'] ?? 60_000),
      maxRequests: Number(process.env['RATE_LIMIT_MAX'] ?? 120),
    }),
  );

  app.enableShutdownHooks();

  const port = Number(process.env['PORT'] ?? process.env['API_PORT'] ?? 4010);
  const host = process.env['API_HOST'] ?? '0.0.0.0';
  await app.listen(port, host);
}
bootstrap();

function resolveCorsOrigins(): string[] | boolean {
  const rawOrigins = process.env['CORS_ORIGINS'] ?? '*';
  if (rawOrigins.trim() === '*') {
    return true;
  }

  return rawOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}
