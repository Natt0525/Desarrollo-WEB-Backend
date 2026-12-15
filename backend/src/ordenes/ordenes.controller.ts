import { Body, Controller, Get, Param, Patch, Post, Query, Req, Res, StreamableFile, UploadedFiles, UseInterceptors } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { Permisos } from '../autenticacion/autenticacion.decorators.js';
import type { SolicitudAutenticada } from '../autenticacion/autenticacion.types.js';
import type { ArchivoSubido } from '../archivos/almacenamiento-imagenes.js';
import type { ActualizarOrdenDto, ActualizarTrabajoDto, ConsultarOrdenesDto, CrearOrdenDto, CrearPresupuestoDto, CrearTrabajoDto, RegistrarPagoDto, ResponderPresupuestoDto } from './ordenes.schemas.js';
import { actualizarOrdenSchema, actualizarTrabajoSchema, codigoOrdenSchema, consultarOrdenesSchema, crearOrdenSchema, crearPresupuestoSchema, crearTrabajoSchema, idSchema, registrarPagoSchema, responderPresupuestoSchema, tipoFotoSchema } from './ordenes.schemas.js';
import { OrdenesService } from './ordenes.service.js';

@Controller('ordenes')
@Permisos('ordenes.gestionar')
export class OrdenesController {
  constructor(private readonly ordenes: OrdenesService) {}

  @Get() listar(@Query({ schema: consultarOrdenesSchema }) consulta: ConsultarOrdenesDto) { return this.ordenes.listar(consulta); }
  @Get(':codigo') obtener(@Param('codigo', { schema: codigoOrdenSchema }) codigo: string) { return this.ordenes.obtener(codigo); }
  @Post() crear(@Body({ schema: crearOrdenSchema }) datos: CrearOrdenDto, @Req() solicitud: SolicitudAutenticada) { return this.ordenes.crear(datos, solicitud.autenticacion!.usuario.id); }
  @Patch(':codigo') actualizar(@Param('codigo', { schema: codigoOrdenSchema }) codigo: string, @Body({ schema: actualizarOrdenSchema }) datos: ActualizarOrdenDto) { return this.ordenes.actualizar(codigo, datos); }
  @Post(':codigo/trabajos') crearTrabajo(@Param('codigo', { schema: codigoOrdenSchema }) codigo: string, @Body({ schema: crearTrabajoSchema }) datos: CrearTrabajoDto) { return this.ordenes.crearTrabajo(codigo, datos); }
  @Patch(':codigo/trabajos/:id') actualizarTrabajo(@Param('codigo', { schema: codigoOrdenSchema }) codigo: string, @Param('id', { schema: idSchema }) id: string, @Body({ schema: actualizarTrabajoSchema }) datos: ActualizarTrabajoDto) { return this.ordenes.actualizarTrabajo(codigo, id, datos); }
  @Post(':codigo/presupuestos') crearPresupuesto(@Param('codigo', { schema: codigoOrdenSchema }) codigo: string, @Body({ schema: crearPresupuestoSchema }) datos: CrearPresupuestoDto, @Req() solicitud: SolicitudAutenticada) { return this.ordenes.crearPresupuesto(codigo, datos, solicitud.autenticacion!.usuario.id); }
  @Post(':codigo/presupuestos/:id/respuesta') responderPresupuesto(@Param('codigo', { schema: codigoOrdenSchema }) codigo: string, @Param('id', { schema: idSchema }) id: string, @Body({ schema: responderPresupuestoSchema }) datos: ResponderPresupuestoDto) { return this.ordenes.responderPresupuesto(codigo, id, datos); }
  @Post(':codigo/pagos') registrarPago(@Param('codigo', { schema: codigoOrdenSchema }) codigo: string, @Body({ schema: registrarPagoSchema }) datos: RegistrarPagoDto, @Req() solicitud: SolicitudAutenticada) { return this.ordenes.registrarPago(codigo, datos, solicitud.autenticacion!.usuario.id); }

  @Post(':codigo/fotos')
  @UseInterceptors(FilesInterceptor('fotos', 5, { limits: { fileSize: 3 * 1024 * 1024, files: 5 } }))
  agregarFotos(@Param('codigo', { schema: codigoOrdenSchema }) codigo: string, @Query('tipo', { schema: tipoFotoSchema }) tipo: 'recepcion' | 'diagnostico' | 'interna' | 'entrega', @UploadedFiles() archivos: ArchivoSubido[]) { return this.ordenes.agregarFotos(codigo, tipo, archivos ?? []); }

  @Get(':codigo/fotos/:id')
  async obtenerFoto(@Param('codigo', { schema: codigoOrdenSchema }) codigo: string, @Param('id', { schema: idSchema }) id: string, @Res({ passthrough: true }) respuesta: Response) {
    const foto = await this.ordenes.obtenerFoto(codigo, id);
    respuesta.set({ 'Content-Type': foto.tipoMime, 'Content-Disposition': `inline; filename="${encodeURIComponent(foto.nombre)}"`, 'Cache-Control': 'private, no-store' });
    return new StreamableFile(foto.contenido);
  }
}

@Controller('mis-trabajos')
@Permisos('trabajos_asignados.ver')
export class MisTrabajosController {
  constructor(private readonly ordenes: OrdenesService) {}
  @Get() listar(@Req() solicitud: SolicitudAutenticada) { return this.ordenes.listarAsignados(solicitud.autenticacion!.usuario.id); }
}
