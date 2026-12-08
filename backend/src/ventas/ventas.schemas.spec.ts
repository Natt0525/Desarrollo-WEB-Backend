import { describe, expect, it } from 'vitest';
import { crearVentaSchema } from './ventas.schemas.js';

const ventaValida = {
  tipoItem: 'pantalla' as const,
  productoCodigo: 'PT-0001',
  cantidad: 2,
  precioUnitario: 250,
  cliente: { nombre: 'Cliente de prueba', telefono: '71234567' },
  pagos: [
    { metodo: 'efectivo' as const, monto: 300 },
    { metodo: 'qr' as const, monto: 200, referencia: 'QR-001' },
  ],
};

describe('crearVentaSchema', () => {
  it('acepta una venta con pagos mixtos reales', () => {
    expect(crearVentaSchema.parse(ventaValida).pagos).toHaveLength(2);
  });

  it('rechaza cantidades fraccionarias', () => {
    expect(() => crearVentaSchema.parse({ ...ventaValida, cantidad: 1.5 })).toThrow();
  });

  it('rechaza métodos de pago que no existen en la base', () => {
    expect(() => crearVentaSchema.parse({
      ...ventaValida,
      pagos: [{ metodo: 'mixto', monto: 500 }],
    })).toThrow();
  });
});
