import { ForbiddenException, UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import { AutenticacionGuard } from './autenticacion.guard.js';
import { BitacoraAccesosController } from './bitacora-accesos.controller.js';

function contexto(token?: string): ExecutionContext {
  const solicitud = { headers: token ? { authorization: `Bearer ${token}` } : {} };
  const controlador = new BitacoraAccesosController({} as never);
  return {
    getHandler: () => controlador.listar.bind(controlador),
    getClass: () => BitacoraAccesosController,
    switchToHttp: () => ({ getRequest: () => solicitud }),
  } as ExecutionContext;
}

function guardConPermisos(permisos: string[]) {
  const autenticarToken = vi.fn().mockResolvedValue({
    id: 'sesion-1',
    usuario: { roles: [{ permisos: permisos.map((codigo) => ({ codigo })) }] },
  });
  return new AutenticacionGuard(new Reflector(), { autenticarToken } as never);
}

describe('Permisos de la bitácora de accesos', () => {
  it('responde 401 sin sesión', async () => {
    await expect(guardConPermisos([]).canActivate(contexto())).rejects.toMatchObject({ constructor: UnauthorizedException, status: 401 });
  });

  it('responde 403 sin permiso administrativo', async () => {
    await expect(guardConPermisos(['reportes.ver']).canActivate(contexto('lector'))).rejects.toMatchObject({ constructor: ForbiddenException, status: 403 });
  });

  it('permite consultar con administracion.gestionar', async () => {
    await expect(guardConPermisos(['administracion.gestionar']).canActivate(contexto('propietaria'))).resolves.toBe(true);
  });
});
