import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Permisos } from '../autenticacion/autenticacion.decorators.js';
import type {
  ActualizarClienteDto,
  ConsultarClientesDto,
  CrearClienteDto,
} from './clientes.schemas.js';
import {
  actualizarClienteSchema,
  codigoClienteSchema,
  consultarClientesSchema,
  crearClienteSchema,
} from './clientes.schemas.js';
import { ClientesService } from './clientes.service.js';

@Controller('clientes')
@Permisos('clientes.gestionar')
export class ClientesController {
  constructor(private readonly clientes: ClientesService) {}

  @Get()
  listar(
    @Query({ schema: consultarClientesSchema }) consulta: ConsultarClientesDto,
  ) {
    return this.clientes.listar(consulta);
  }

  @Get(':codigo')
  obtener(@Param('codigo', { schema: codigoClienteSchema }) codigo: string) {
    return this.clientes.obtener(codigo);
  }

  @Post()
  crear(@Body({ schema: crearClienteSchema }) datos: CrearClienteDto) {
    return this.clientes.crear(datos);
  }

  @Patch(':codigo')
  actualizar(
    @Param('codigo', { schema: codigoClienteSchema }) codigo: string,
    @Body({ schema: actualizarClienteSchema }) datos: ActualizarClienteDto,
  ) {
    return this.clientes.actualizar(codigo, datos);
  }

  @Delete(':codigo')
  desactivar(@Param('codigo', { schema: codigoClienteSchema }) codigo: string) {
    return this.clientes.desactivar(codigo);
  }

  @Post(':codigo/reactivar')
  reactivar(@Param('codigo', { schema: codigoClienteSchema }) codigo: string) {
    return this.clientes.reactivar(codigo);
  }
}
