import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UploadedFiles, UseInterceptors } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { Permisos } from '../autenticacion/autenticacion.decorators.js';
import type { ArchivoSubido } from '../archivos/almacenamiento-imagenes.js';
import type {
  ActualizarCelularDto,
  ConsultarCelularesDto,
  CrearCelularDto,
} from './celulares.schemas.js';
import {
  actualizarCelularSchema,
  codigoCelularSchema,
  consultarCelularesSchema,
  crearCelularSchema,
} from './celulares.schemas.js';
import { CelularesService } from './celulares.service.js';

@Controller('celulares')
@Permisos('inventario.gestionar')
export class CelularesController {
  constructor(private readonly celulares: CelularesService) {}

  @Get()
  listar(@Query({ schema: consultarCelularesSchema }) consulta: ConsultarCelularesDto) {
    return this.celulares.listar(consulta);
  }

  @Get(':codigo')
  obtener(@Param('codigo', { schema: codigoCelularSchema }) codigo: string) {
    return this.celulares.obtenerPresentado(codigo);
  }

  @Post()
  crear(@Body({ schema: crearCelularSchema }) datos: CrearCelularDto) {
    return this.celulares.crear(datos);
  }

  @Post(':codigo/fotos')
  @UseInterceptors(FilesInterceptor('fotos', 5, { limits: { fileSize: 3 * 1024 * 1024, files: 5 } }))
  reemplazarFotos(
    @Param('codigo', { schema: codigoCelularSchema }) codigo: string,
    @UploadedFiles() archivos: ArchivoSubido[],
  ) {
    return this.celulares.reemplazarFotos(codigo, archivos ?? []);
  }

  @Patch(':codigo')
  actualizar(
    @Param('codigo', { schema: codigoCelularSchema }) codigo: string,
    @Body({ schema: actualizarCelularSchema }) datos: ActualizarCelularDto,
  ) {
    return this.celulares.actualizar(codigo, datos);
  }

  @Delete(':codigo')
  desactivar(@Param('codigo', { schema: codigoCelularSchema }) codigo: string) {
    return this.celulares.desactivar(codigo);
  }

  @Post(':codigo/reactivar')
  reactivar(@Param('codigo', { schema: codigoCelularSchema }) codigo: string) {
    return this.celulares.reactivar(codigo);
  }
}
