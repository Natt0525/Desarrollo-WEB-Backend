import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Celular } from '../celulares/celular.entity.js';
import { Cliente } from '../clientes/cliente.entity.js';
import { Pantalla } from '../pantallas/pantalla.entity.js';
import { ItemVenta, MovimientoInventario, PagoVenta, Venta } from './ventas.entities.js';
import { VentasController } from './ventas.controller.js';
import { VentasService } from './ventas.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Venta, ItemVenta, PagoVenta, MovimientoInventario, Cliente, Celular, Pantalla])],
  controllers: [VentasController],
  providers: [VentasService],
})
export class VentasModule {}
