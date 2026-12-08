import { Body, Controller, Get, Param, Post, Req } from '@nestjs/common';
import { Permisos } from '../autenticacion/autenticacion.decorators.js';
import type { SolicitudAutenticada } from '../autenticacion/autenticacion.types.js';
import type { CrearVentaDto } from './ventas.schemas.js';
import { codigoVentaSchema, crearVentaSchema } from './ventas.schemas.js';
import { VentasService } from './ventas.service.js';

@Controller('ventas')
@Permisos('ventas.gestionar')
export class VentasController {
  constructor(private readonly ventas: VentasService) {}

  @Post()
  crear(
    @Body({ schema: crearVentaSchema }) datos: CrearVentaDto,
    @Req() solicitud: SolicitudAutenticada,
  ) {
    return this.ventas.crear(datos, solicitud.autenticacion!.usuario);
  }

  @Get(':codigo')
  obtener(@Param('codigo', { schema: codigoVentaSchema }) codigo: string) {
    return this.ventas.obtener(codigo);
  }
}
