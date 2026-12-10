import { StandardSchemaValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule, type SwaggerDocumentOptions } from '@nestjs/swagger';
import { createSchema } from 'zod-openapi';
import { AppModule } from './app.module.js';
import { RUTA_FOTOS_PUBLICAS } from './archivos/almacenamiento-imagenes.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const saltosProxy = Number(process.env.TRUST_PROXY_HOPS ?? 0);
  if (saltosProxy > 0) app.set('trust proxy', saltosProxy);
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
  if (process.env.NODE_ENV !== 'production' || process.env.API_DOCS_ENABLED === 'true') {
    const configuracionSwagger = new DocumentBuilder()
      .setTitle('API ZION TECH')
      .setDescription('API para autenticación, inventarios, clientes, técnicos, ganancias, ventas, catálogos públicos y reportes.')
      .setVersion('1.0')
      .addTag('bitacora-accesos', 'Consulta administrativa de eventos de acceso')
      .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'Token de sesión' }, 'sesion')
      .addTag('autenticacion', 'Acceso, sesión y recuperación de contraseña')
      .addTag('celulares', 'Inventario privado de celulares usados')
      .addTag('pantallas', 'Inventario privado de pantallas')
      .addTag('clientes', 'Administración de clientes')
      .addTag('tecnicos', 'Administración de técnicos')
      .addTag('ganancias', 'Trabajos terminados y comisiones')
      .addTag('ventas', 'Ventas y comprobantes')
      .addTag('reportes', 'Resumen mensual y reporte PDF')
      .addTag('catalogo-publico', 'Catálogos públicos sin datos privados')
      .build();
    const opcionesDocumento: SwaggerDocumentOptions = {
      standardSchemaConverter: (schema, { schemaType }) => {
        const convertido = createSchema(schema as never, { io: schemaType, openapiVersion: '3.0.0' });
        return { schema: convertido.schema, components: convertido.components };
      },
    };
    const documento = () => SwaggerModule.createDocument(app, configuracionSwagger, opcionesDocumento);
    SwaggerModule.setup('documentacion', app, documento, {
      customSiteTitle: 'API ZION TECH',
      jsonDocumentUrl: 'documentacion/openapi.json',
      yamlDocumentUrl: 'documentacion/openapi.yaml',
      swaggerOptions: { persistAuthorization: true },
    });
  }
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
