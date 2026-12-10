import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Permisos } from './autenticacion.decorators.js';
import { consultarBitacoraSchema, type ConsultarBitacoraDto } from './autenticacion.schemas.js';
import { AutenticacionService } from './autenticacion.service.js';

@Controller('bitacora-accesos')
@ApiTags('bitacora-accesos')
@Permisos('administracion.gestionar')
export class BitacoraAccesosController {
  constructor(private readonly autenticacion: AutenticacionService) {}

  @Get()
  listar(@Query({ schema: consultarBitacoraSchema }) consulta: ConsultarBitacoraDto) {
    return this.autenticacion.listarBitacora(consulta);
  }
}
