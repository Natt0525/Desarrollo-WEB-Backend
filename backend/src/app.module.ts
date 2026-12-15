import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ClientesModule } from './clientes/clientes.module.js';
import { CelularesModule } from './celulares/celulares.module.js';
import { validateEnvironment } from './config/environment.js';
import { DatabaseHealthController } from './database/database-health.controller.js';
import { TecnicosModule } from './tecnicos/tecnicos.module.js';
import { PantallasModule } from './pantallas/pantallas.module.js';
import { GananciasModule } from './ganancias/ganancias.module.js';
import { CatalogoPublicoModule } from './catalogo-publico/catalogo-publico.module.js';
import { AutenticacionModule } from './autenticacion/autenticacion.module.js';
import { VentasModule } from './ventas/ventas.module.js';
import { ReportesModule } from './reportes/reportes.module.js';
import { OrdenesModule } from './ordenes/ordenes.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      cache: true,
      isGlobal: true,
      validate: validateEnvironment,
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql',
        host: config.getOrThrow<string>('DB_HOST'),
        port: config.getOrThrow<number>('DB_PORT'),
        username: config.getOrThrow<string>('DB_USERNAME'),
        password: config.get<string>('DB_PASSWORD', ''),
        database: config.getOrThrow<string>('DB_DATABASE'),
        autoLoadEntities: true,
        synchronize: false,
        charset: 'utf8mb4',
        timezone: 'Z',
        logging: config.get<string>('DB_LOGGING') === 'true',
        ssl: config.get<string>('DB_SSL') === 'true'
          ? { rejectUnauthorized: true }
          : undefined,
        retryAttempts: 3,
        retryDelay: 1_000,
      }),
    }),
    ClientesModule,
    TecnicosModule,
    CelularesModule,
    PantallasModule,
    GananciasModule,
    CatalogoPublicoModule,
    AutenticacionModule,
    VentasModule,
    ReportesModule,
    OrdenesModule,
  ],
  controllers: [AppController, DatabaseHealthController],
  providers: [AppService],
})
export class AppModule {}
