import { StandardSchemaValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { RUTA_FOTOS_PUBLICAS } from './archivos/almacenamiento-imagenes.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.useStaticAssets(RUTA_FOTOS_PUBLICAS, { prefix: '/archivos/' });
  const origenesConfigurados = process.env.FRONTEND_ORIGIN
    ?.split(',')
    .map((origen) => origen.trim());
  const origenesFrontend = origenesConfigurados ?? [
    /^http:\/\/localhost:\d+$/,
    /^http:\/\/127\.0\.0\.1:\d+$/,
  ];
  app.enableCors({
    origin: origenesFrontend,
  });
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
