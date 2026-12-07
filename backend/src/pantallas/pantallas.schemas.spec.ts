import { describe, expect, it } from 'vitest';
import { ajustarStockSchema, actualizarPantallaSchema, crearPantallaSchema } from './pantallas.schemas.js';

const pantallaValida = {
  marca: 'Samsung',
  modelo: 'Galaxy A54',
  tecnologia: 'AMOLED',
  tieneMarco: true,
  panelOriginal: false,
  calidad: 'Compatible premium',
  stock: 3,
  precio: 650,
  costo: 420,
  proveedor: 'Proveedor de prueba',
  compatibilidades: [{ marca: 'Samsung', modelo: 'Galaxy A54', codigoModelo: 'SM-A546' }],
};

describe('esquemas de pantallas', () => {
  it('acepta una pantalla válida', () => {
    expect(crearPantallaSchema.safeParse(pantallaValida).success).toBe(true);
  });

  it('rechaza stock negativo', () => {
    expect(crearPantallaSchema.safeParse({ ...pantallaValida, stock: -1 }).success).toBe(false);
  });

  it('requiere al menos una compatibilidad', () => {
    expect(crearPantallaSchema.safeParse({ ...pantallaValida, compatibilidades: [] }).success).toBe(false);
  });

  it('rechaza una actualización vacía', () => {
    expect(actualizarPantallaSchema.safeParse({}).success).toBe(false);
  });

  it('acepta un ajuste de stock entero', () => {
    expect(ajustarStockSchema.safeParse({ stock: 0 }).success).toBe(true);
  });
});
