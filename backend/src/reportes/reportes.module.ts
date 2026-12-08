import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TrabajoReparacion } from '../ganancias/trabajo-reparacion.entity.js';
import { Venta } from '../ventas/ventas.entities.js';
import { ReportesController } from './reportes.controller.js';
import { ReportesService } from './reportes.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([TrabajoReparacion, Venta])],
  controllers: [ReportesController],
  providers: [ReportesService],
})
export class ReportesModule {}
