import { ForbiddenException, UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import { AutenticacionGuard } from '../autenticacion/autenticacion.guard.js';
import { GananciasController } from './ganancias.controller.js';

function contexto(
  metodo: 'listar' | 'crear' | 'actualizarCapital',
  token?: string,
): ExecutionContext {
  const solicitud = { headers: token ? { authorization: `Bearer ${token}` } : {} };
  return {
    getHandler: () => GananciasController.prototype[metodo],
    getClass: () => GananciasController,
    switchToHttp: () => ({ getRequest: () => solicitud }),
  } as ExecutionContext;
}

function guardConPermisos(permisos: string[]) {
  const autenticarToken = vi.fn().mockResolvedValue({
    id: 'sesion-1',
    usuario: {
      roles: [{ permisos: permisos.map((codigo) => ({ codigo })) }],
    },
  });
  return new AutenticacionGuard(
    new Reflector(),
    { autenticarToken } as never,
  );
}

describe('Permisos de Ganancias', () => {
  it('responde 401 al consultar sin sesión', async () => {
    const guard = guardConPermisos([]);

    await expect(guard.canActivate(contexto('listar'))).rejects.toMatchObject({
      constructor: UnauthorizedException,
      status: 401,
    });
  });

  it('permite consultar con reportes.ver', async () => {
    const guard = guardConPermisos(['reportes.ver']);

    await expect(guard.canActivate(contexto('listar', 'token-lector'))).resolves.toBe(true);
  });

  it.each(['crear', 'actualizarCapital'] as const)(
    'responde 403 al intentar %s con permiso solo de reportes',
    async (metodo) => {
      const guard = guardConPermisos(['reportes.ver']);

      await expect(guard.canActivate(contexto(metodo, 'token-lector'))).rejects.toMatchObject({
        constructor: ForbiddenException,
        status: 403,
      });
    },
  );

  it.each(['crear', 'actualizarCapital'] as const)(
    'permite %s con ordenes.gestionar',
    async (metodo) => {
      const guard = guardConPermisos(['ordenes.gestionar']);

      await expect(guard.canActivate(contexto(metodo, 'token-gestor'))).resolves.toBe(true);
    },
  );
});
