import { describe, expect, it } from 'vitest';
import { actualizarTrabajoSchema, crearOrdenSchema, crearPresupuestoSchema, registrarPagoSchema } from './ordenes.schemas.js';

describe('ordenes schemas', () => {
  it('acepta una recepción con verificación pendiente', () => {
    expect(crearOrdenSchema.parse({
      clienteCodigo: 'CL-001', marca: 'Samsung', modelo: 'A54', fallaReportada: 'No enciende',
      verificacionPendiente: true, fechaRecepcion: '2026-12-08',
    }).verificacionPendiente).toBe(true);
  });

  it('rechaza importes negativos y presupuestos sin items', () => {
    expect(() => actualizarTrabajoSchema.parse({ capital: -1 })).toThrow();
    expect(() => crearPresupuestoSchema.parse({ items: [] })).toThrow();
    expect(() => registrarPagoSchema.parse({ tipo: 'anticipo', monto: 0, metodo: 'qr', fecha: '2026-12-08' })).toThrow();
  });

  it('conserva el vínculo opcional entre item y trabajo', () => {
    const datos = crearPresupuestoSchema.parse({ items: [{ trabajoId: '12', descripcion: 'Cambio de pantalla', cantidad: 1, precioUnitario: 450 }] });
    expect(datos.items[0]).toMatchObject({ trabajoId: '12', precioUnitario: 450 });
  });
});
