import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UploadedFiles, UseInterceptors } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { Permisos } from '../autenticacion/autenticacion.decorators.js';
import type { ArchivoSubido } from '../archivos/almacenamiento-imagenes.js';
import type {
  ActualizarPantallaDto,
  AjustarStockDto,
  ConsultarPantallasDto,
  CrearPantallaDto,
} from './pantallas.schemas.js';
import {
  actualizarPantallaSchema,
  ajustarStockSchema,
  codigoPantallaSchema,
  consultarPantallasSchema,
  crearPantallaSchema,
} from './pantallas.schemas.js';
import { PantallasService } from './pantallas.service.js';

@Controller('pantallas')
@Permisos('inventario.gestionar')
export class PantallasController {
  constructor(private readonly pantallas: PantallasService) {}

  @Get()
  listar(@Query({ schema: consultarPantallasSchema }) consulta: ConsultarPantallasDto) {
    return this.pantallas.listar(consulta);
  }

  @Get(':codigo')
  obtener(@Param('codigo', { schema: codigoPantallaSchema }) codigo: string) {
    return this.pantallas.obtenerPresentado(codigo);
  }

  @Post()
  crear(@Body({ schema: crearPantallaSchema }) datos: CrearPantallaDto) {
    return this.pantallas.crear(datos);
  }

  @Post(':codigo/fotos')
  @UseInterceptors(FilesInterceptor('fotos', 5, { limits: { fileSize: 3 * 1024 * 1024, files: 5 } }))
  reemplazarFotos(
    @Param('codigo', { schema: codigoPantallaSchema }) codigo: string,
    @UploadedFiles() archivos: ArchivoSubido[],
  ) {
    return this.pantallas.reemplazarFotos(codigo, archivos ?? []);
  }

  @Patch(':codigo')
  actualizar(
    @Param('codigo', { schema: codigoPantallaSchema }) codigo: string,
    @Body({ schema: actualizarPantallaSchema }) datos: ActualizarPantallaDto,
  ) {
    return this.pantallas.actualizar(codigo, datos);
  }

  @Patch(':codigo/stock')
  ajustarStock(
    @Param('codigo', { schema: codigoPantallaSchema }) codigo: string,
    @Body({ schema: ajustarStockSchema }) datos: AjustarStockDto,
  ) {
    return this.pantallas.ajustarStock(codigo, datos);
  }

  @Delete(':codigo')
  desactivar(@Param('codigo', { schema: codigoPantallaSchema }) codigo: string) {
    return this.pantallas.desactivar(codigo);
  }

  @Post(':codigo/reactivar')
  reactivar(@Param('codigo', { schema: codigoPantallaSchema }) codigo: string) {
    return this.pantallas.reactivar(codigo);
  }
}
