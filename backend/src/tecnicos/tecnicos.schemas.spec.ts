import { describe, expect, it } from 'vitest';
import {
  actualizarTecnicoSchema,
  consultarTecnicosSchema,
  crearTecnicoSchema,
} from './tecnicos.schemas.js';

describe('tecnicos schemas', () => {
  it('convierte el filtro de inactivos', () => {
    expect(
      consultarTecnicosSchema.parse({ incluirInactivos: 'true' }),
    ).toEqual({ buscar: '', incluirInactivos: true });
  });

  it('acepta las especialidades confirmadas', () => {
    expect(
      crearTecnicoSchema.parse({
        nombre: 'José Vargas',
        cargo: 'Técnico senior',
        especialidad: 'Microsoldadura',
        turno: 'Mañana',
      }).especialidad,
    ).toBe('Microsoldadura');
  });

  it('rechaza actualizaciones vacías', () => {
    expect(() => actualizarTecnicoSchema.parse({})).toThrow();
  });
});
