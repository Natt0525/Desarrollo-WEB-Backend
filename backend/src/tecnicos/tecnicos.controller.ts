import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Permisos } from '../autenticacion/autenticacion.decorators.js';
import type {
  ActualizarTecnicoDto,
  ConsultarTecnicosDto,
  CrearTecnicoDto,
} from './tecnicos.schemas.js';
import {
  actualizarTecnicoSchema,
  codigoTecnicoSchema,
  consultarTecnicosSchema,
  crearTecnicoSchema,
} from './tecnicos.schemas.js';
import { TecnicosService } from './tecnicos.service.js';

@Controller('tecnicos')
@Permisos('administracion.gestionar')
export class TecnicosController {
  constructor(private readonly tecnicos: TecnicosService) {}

  @Get()
  listar(
    @Query({ schema: consultarTecnicosSchema }) consulta: ConsultarTecnicosDto,
  ) {
    return this.tecnicos.listar(consulta);
  }

  @Get(':codigo')
  obtener(@Param('codigo', { schema: codigoTecnicoSchema }) codigo: string) {
    return this.tecnicos.obtener(codigo);
  }

  @Post()
  crear(@Body({ schema: crearTecnicoSchema }) datos: CrearTecnicoDto) {
    return this.tecnicos.crear(datos);
  }

  @Patch(':codigo')
  actualizar(
    @Param('codigo', { schema: codigoTecnicoSchema }) codigo: string,
    @Body({ schema: actualizarTecnicoSchema }) datos: ActualizarTecnicoDto,
  ) {
    return this.tecnicos.actualizar(codigo, datos);
  }

  @Delete(':codigo')
  desactivar(@Param('codigo', { schema: codigoTecnicoSchema }) codigo: string) {
    return this.tecnicos.desactivar(codigo);
  }

  @Post(':codigo/reactivar')
  reactivar(@Param('codigo', { schema: codigoTecnicoSchema }) codigo: string) {
    return this.tecnicos.reactivar(codigo);
  }
}
