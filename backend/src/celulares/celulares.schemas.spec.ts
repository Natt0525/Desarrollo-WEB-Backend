import { describe, expect, it } from 'vitest';
import { actualizarCelularSchema, crearCelularSchema } from './celulares.schemas.js';

const celularValido = {
  marca: 'Samsung',
  modelo: 'Galaxy S22',
  imei: '358321123454821',
  ram: '8 GB',
  almacenamiento: '128 GB',
  color: 'Negro',
  estadoEstetico: '9/10',
  bateria: 88,
  costo: 1740,
  precio: 2350,
  revisiones: [
    { componente: 'Glass', resultado: 'Original' },
    { componente: 'Pantalla', resultado: 'Original' },
    { componente: 'Batería', resultado: 'Original' },
  ],
};

describe('esquemas de celulares', () => {
  it('acepta un celular válido', () => {
    expect(crearCelularSchema.safeParse(celularValido).success).toBe(true);
  });

  it('rechaza un IMEI que no tenga 15 dígitos', () => {
    expect(crearCelularSchema.safeParse({ ...celularValido, imei: '123' }).success).toBe(false);
  });

  it('rechaza revisiones repetidas', () => {
    const revisiones = celularValido.revisiones.map(() => ({ componente: 'Glass', resultado: 'Original' }));
    expect(crearCelularSchema.safeParse({ ...celularValido, revisiones }).success).toBe(false);
  });

  it('rechaza una actualización vacía', () => {
    expect(actualizarCelularSchema.safeParse({}).success).toBe(false);
  });
});
