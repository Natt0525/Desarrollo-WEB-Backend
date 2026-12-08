import { Controller, Get, Query, StreamableFile } from '@nestjs/common';
import { Permisos } from '../autenticacion/autenticacion.decorators.js';
import type { ConsultaReporteDto } from './reportes.schemas.js';
import { consultaReporteSchema } from './reportes.schemas.js';
import { ReportesService } from './reportes.service.js';

@Controller('reportes')
@Permisos('reportes.ver')
export class ReportesController {
  constructor(private readonly reportes: ReportesService) {}

  @Get('mensual')
  mensual(@Query({ schema: consultaReporteSchema }) consulta: ConsultaReporteDto) {
    return this.reportes.resumen(consulta.mes);
  }

  @Get('mensual.pdf')
  async pdf(@Query({ schema: consultaReporteSchema }) consulta: ConsultaReporteDto) {
    const archivo = await this.reportes.pdf(consulta.mes);
    return new StreamableFile(archivo, {
      type: 'application/pdf',
      disposition: `attachment; filename="zion-tech-reporte-${consulta.mes}.pdf"`,
      length: archivo.length,
    });
  }
}
