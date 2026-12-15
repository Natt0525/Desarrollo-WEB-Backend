import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Cliente } from '../clientes/cliente.entity.js';
import { OrdenReparacion } from '../ganancias/orden-reparacion.entity.js';
import { PagoReparacion } from '../ganancias/pago-reparacion.entity.js';
import { TrabajoReparacion } from '../ganancias/trabajo-reparacion.entity.js';
import { Tecnico } from '../tecnicos/tecnico.entity.js';
import { FotoOrden } from './foto-orden.entity.js';
import { MisTrabajosController, OrdenesController } from './ordenes.controller.js';
import { OrdenesService } from './ordenes.service.js';
import { ItemPresupuesto, Presupuesto, RespuestaPresupuesto } from './presupuesto.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Cliente, Tecnico, OrdenReparacion, TrabajoReparacion, PagoReparacion, FotoOrden, Presupuesto, ItemPresupuesto, RespuestaPresupuesto])],
  controllers: [OrdenesController, MisTrabajosController],
  providers: [OrdenesService],
})
export class OrdenesModule {}
