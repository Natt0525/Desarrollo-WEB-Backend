import { consultaReporteSchema } from './reportes.schemas.js';

describe('reportes schemas', () => {
  it('acepta un mes valido', () => {
    expect(consultaReporteSchema.parse({ mes: '2026-12' })).toEqual({ mes: '2026-12' });
  });

  it.each(['2026-00', '2026-13', '12-2026', '2026-1'])('rechaza el mes %s', (mes) => {
    expect(() => consultaReporteSchema.parse({ mes })).toThrow();
  });
});
