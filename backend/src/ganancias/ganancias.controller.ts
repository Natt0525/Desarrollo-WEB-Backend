import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Permisos } from '../autenticacion/autenticacion.decorators.js';
import type { ActualizarCapitalDto, ConsultarGananciasDto, CrearGananciaDto } from './ganancias.schemas.js';
import { actualizarCapitalSchema, consultarGananciasSchema, crearGananciaSchema, idTrabajoSchema } from './ganancias.schemas.js';
import { GananciasService } from './ganancias.service.js';

@Controller('ganancias')
@Permisos('reportes.ver')
export class GananciasController {
  constructor(private readonly ganancias: GananciasService) {}

  @Get()
  listar(@Query({ schema: consultarGananciasSchema }) consulta: ConsultarGananciasDto) {
    return this.ganancias.listar(consulta);
  }

  @Post()
  crear(@Body({ schema: crearGananciaSchema }) datos: CrearGananciaDto) {
    return this.ganancias.crear(datos);
  }

  @Patch(':id/capital')
  actualizarCapital(
    @Param('id', { schema: idTrabajoSchema }) id: string,
    @Body({ schema: actualizarCapitalSchema }) datos: ActualizarCapitalDto,
  ) {
    return this.ganancias.actualizarCapital(id, datos);
  }
}
