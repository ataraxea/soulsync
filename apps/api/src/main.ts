import type { NestExpressApplication } from '@nestjs/platform-express';
import { resolve } from 'node:path';
import cookieParser from 'cookie-parser';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);

  app.setGlobalPrefix('api/v1');
  app.enableShutdownHooks();

  app.use(helmet());

  app.useStaticAssets(
    resolve(process.cwd(), 'uploads', 'covers'),
    {
      prefix: '/uploads/covers/',
      index: false,
      setHeaders: (response) => {
        response.setHeader(
          'Cross-Origin-Resource-Policy',
          'cross-origin',
        );
        response.setHeader(
          'X-Content-Type-Options',
          'nosniff',
        );
      },
    },
  );

  app.useStaticAssets(
    resolve(process.cwd(), 'uploads', 'avatars'),
    {
      prefix: '/uploads/avatars/',
      index: false,
      setHeaders: (response) => {
        response.setHeader(
          'Cross-Origin-Resource-Policy',
          'cross-origin',
        );
        response.setHeader(
          'X-Content-Type-Options',
          'nosniff',
        );
      },
    },
  );
  app.use(cookieParser());

  app.enableCors({
    origin: config.get<string>('FRONTEND_URL', 'http://localhost:3000'),
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  if (config.get<string>('NODE_ENV') !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('SoulSync API')
      .setDescription('Find your musical soulmate.')
      .setVersion('1.0')
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);

    SwaggerModule.setup('docs', app, document);
  }

  const port = Number(config.get('PORT', 4000));

  await app.listen(port);

  console.log(`SoulSync API: http://localhost:${port}/api/v1`);
  console.log(`Swagger: http://localhost:${port}/docs`);
}

void bootstrap();

