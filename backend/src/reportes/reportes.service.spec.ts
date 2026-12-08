import type { Repository } from 'typeorm';
import type { TrabajoReparacion } from '../ganancias/trabajo-reparacion.entity.js';
import type { Venta } from '../ventas/ventas.entities.js';
import { ReportesService } from './reportes.service.js';

function repositorioVacio<T>() {
  const constructor = {
    leftJoinAndSelect: () => constructor,
    where: () => constructor,
    andWhere: () => constructor,
    getMany: async () => [],
  };
  return { createQueryBuilder: () => constructor } as unknown as Repository<T>;
}

describe('ReportesService', () => {
  const servicio = new ReportesService(repositorioVacio<TrabajoReparacion>(), repositorioVacio<Venta>());

  it('crea un resumen mensual vacio con totales consistentes', async () => {
    const reporte = await servicio.resumen('2026-12');
    expect(reporte.totales).toEqual({ ingresos: 0, costos: 0, comisiones: 0, gananciaBruta: 0, resultadoNeto: 0, operaciones: 0 });
    expect(reporte.serieDiaria).toEqual([]);
  });

  it('genera un archivo PDF valido aun cuando el mes no tiene movimientos', async () => {
    const archivo = await servicio.pdf('2026-12');
    expect(archivo.subarray(0, 5).toString()).toBe('%PDF-');
    expect(archivo.length).toBeGreaterThan(1_000);
  });
});
