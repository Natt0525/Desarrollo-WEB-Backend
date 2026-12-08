import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Cliente } from '../clientes/cliente.entity.js';
import { Tecnico } from '../tecnicos/tecnico.entity.js';
import { ComisionTecnico } from './comision-tecnico.entity.js';
import { GananciasController } from './ganancias.controller.js';
import { GananciasService } from './ganancias.service.js';
import { OrdenReparacion } from './orden-reparacion.entity.js';
import { PagoReparacion } from './pago-reparacion.entity.js';
import { TrabajoReparacion } from './trabajo-reparacion.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Cliente, Tecnico, OrdenReparacion, TrabajoReparacion, PagoReparacion, ComisionTecnico])],
  controllers: [GananciasController],
  providers: [GananciasService],
})
export class GananciasModule {}
