import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CompatibilidadPantalla } from './compatibilidad-pantalla.entity.js';
import { Pantalla } from './pantalla.entity.js';
import { PantallasController } from './pantallas.controller.js';
import { PantallasService } from './pantallas.service.js';
import { Proveedor } from './proveedor.entity.js';
import { FotoPantalla } from './foto-pantalla.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Pantalla, CompatibilidadPantalla, Proveedor, FotoPantalla])],
  controllers: [PantallasController],
  providers: [PantallasService],
})
export class PantallasModule {}
