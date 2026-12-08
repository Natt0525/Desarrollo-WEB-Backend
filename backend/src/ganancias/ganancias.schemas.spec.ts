import { describe, expect, it } from 'vitest';
import { actualizarCapitalSchema, consultarGananciasSchema, crearGananciaSchema } from './ganancias.schemas.js';

describe('ganancias schemas', () => {
  it('acepta un trabajo completo y aplica efectivo por defecto', () => {
    expect(crearGananciaSchema.parse({
      clienteCodigo: 'CL-001', tecnicoCodigo: 'TEC001', trabajo: 'Cambio de pantalla',
      cobrado: 250, capital: 100, fecha: '2026-12-07',
    }).metodoPago).toBe('efectivo');
  });

  it('valida el mes y los montos', () => {
    expect(consultarGananciasSchema.parse({ mes: '2026-12' })).toEqual({ mes: '2026-12' });
    expect(() => actualizarCapitalSchema.parse({ capital: -1 })).toThrow();
  });
});
