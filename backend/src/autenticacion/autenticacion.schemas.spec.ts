import { describe, expect, it } from 'vitest';
import { cambiarEstadoUsuarioSchema, configurarPropietarioSchema, consultarBitacoraSchema, crearUsuarioSchema } from './autenticacion.schemas.js';

describe('esquemas de gestion de usuarios', () => {
  it.each(['propietario', 'editor', 'redactor'])('acepta el rol %s', (rol) => {
    const resultado = crearUsuarioSchema.safeParse({
      nombreUsuario: `usuario_${rol}`,
      correo: `${rol}@example.com`,
      contrasena: 'Temporal2026',
      rol,
    });
    expect(resultado.success).toBe(true);
  });

  it('exige una ficha técnica para una cuenta de técnico', () => {
    const base = { nombreUsuario: 'tecnico', correo: 'tecnico@example.com', contrasena: 'Temporal2026', rol: 'tecnico' };
    expect(crearUsuarioSchema.safeParse(base).success).toBe(false);
    expect(crearUsuarioSchema.safeParse({ ...base, tecnicoCodigo: 'TEC001' }).success).toBe(true);
  });

  it('rechaza un rol que no esta autorizado', () => {
    expect(crearUsuarioSchema.safeParse({
      nombreUsuario: 'invitado',
      correo: null,
      contrasena: 'Temporal2026',
      rol: 'superusuario',
    }).success).toBe(false);
  });

  it('requiere un estado booleano', () => {
    expect(cambiarEstadoUsuarioSchema.safeParse({ activo: false }).success).toBe(true);
    expect(cambiarEstadoUsuarioSchema.safeParse({ activo: 'no' }).success).toBe(false);
  });

  it('exige un secreto robusto para configurar la primera cuenta', () => {
    const base = {
      nombreUsuario: 'propietaria',
      correo: 'propietaria@example.com',
      contrasena: 'TallerSeguro2026!',
    };
    expect(configurarPropietarioSchema.safeParse({ ...base, tokenConfiguracion: 'corto' }).success).toBe(false);
    expect(configurarPropietarioSchema.safeParse({ ...base, tokenConfiguracion: 'b'.repeat(32) }).success).toBe(true);
  });

  it('valida paginación y rango de la bitácora', () => {
    expect(consultarBitacoraSchema.parse({})).toMatchObject({ pagina: 1, limite: 25, buscar: '' });
    expect(consultarBitacoraSchema.safeParse({ pagina: '2', limite: '50', evento: 'bloqueo' }).success).toBe(true);
    expect(consultarBitacoraSchema.safeParse({ pagina: '0' }).success).toBe(false);
    expect(consultarBitacoraSchema.safeParse({ limite: '101' }).success).toBe(false);
    expect(consultarBitacoraSchema.safeParse({ desde: '2026-12-10', hasta: '2026-12-09' }).success).toBe(false);
  });
});
