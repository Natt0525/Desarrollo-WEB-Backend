import { describe, expect, it } from 'vitest';
import { cambiarEstadoUsuarioSchema, crearUsuarioSchema } from './autenticacion.schemas.js';

describe('esquemas de gestion de usuarios', () => {
  it.each(['propietario', 'editor', 'redactor', 'tecnico'])('acepta el rol %s', (rol) => {
    const resultado = crearUsuarioSchema.safeParse({
      nombreUsuario: `usuario_${rol}`,
      correo: `${rol}@example.com`,
      contrasena: 'Temporal2026',
      rol,
    });
    expect(resultado.success).toBe(true);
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
});
