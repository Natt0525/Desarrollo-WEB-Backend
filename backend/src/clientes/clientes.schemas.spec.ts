import { describe, expect, it } from 'vitest';
import {
  actualizarClienteSchema,
  consultarClientesSchema,
  crearClienteSchema,
} from './clientes.schemas.js';

describe('clientes schemas', () => {
  it('normaliza una consulta sin parámetros', () => {
    expect(consultarClientesSchema.parse({})).toEqual({
      buscar: '',
      incluirInactivos: false,
    });
  });

  it('acepta un cliente válido', () => {
    expect(
      crearClienteSchema.parse({
        nombre: 'Ana Pérez',
        telefono: '720 48126',
        correo: 'ana@example.com',
        modeloCelular: 'Samsung Galaxy A54 5G',
      }),
    ).toMatchObject({
      nombre: 'Ana Pérez',
      telefono: '720 48126',
      modeloCelular: 'Samsung Galaxy A54 5G',
    });
  });

  it('rechaza actualizaciones vacías', () => {
    expect(() => actualizarClienteSchema.parse({})).toThrow();
  });
});
