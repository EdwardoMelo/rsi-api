import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const config = app.get(ConfigService);
  const port = config.get<number>('port', 5000);
  const corsAllowAll = config.get<boolean>('cors.allowAll', false);
  const corsOrigins = config.get<string[]>('cors.origins', []);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  if (corsAllowAll) {
    app.enableCors({ origin: true, credentials: true });
  } else if (corsOrigins.length > 0) {
    app.enableCors({ origin: corsOrigins, credentials: true });
  }

  app.setGlobalPrefix('api');

  await app.listen(port);
  console.log(`RSI API running on http://localhost:${port}/api`);
}

bootstrap();
