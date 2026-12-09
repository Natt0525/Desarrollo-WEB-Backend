import { ForbiddenException, UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import { AutenticacionGuard } from '../autenticacion/autenticacion.guard.js';
import { OrdenesController } from './ordenes.controller.js';

function contexto(token?: string): ExecutionContext {
  const solicitud = { headers: token ? { authorization: `Bearer ${token}` } : {} };
  return {
    // oxlint-disable-next-line typescript/unbound-method
    getHandler: () => OrdenesController.prototype.listar,
    getClass: () => OrdenesController,
    switchToHttp: () => ({ getRequest: () => solicitud }),
  } as ExecutionContext;
}

function guardConPermisos(permisos: string[]) {
  const autenticarToken = vi.fn().mockResolvedValue({ id: 'sesion-1', usuario: { roles: [{ permisos: permisos.map((codigo) => ({ codigo })) }] } });
  return new AutenticacionGuard(new Reflector(), { autenticarToken } as never);
}

describe('Permisos de Órdenes', () => {
  it('responde 401 sin sesión', async () => {
    await expect(guardConPermisos([]).canActivate(contexto())).rejects.toMatchObject({ constructor: UnauthorizedException, status: 401 });
  });

  it('responde 403 con acceso solo a reportes', async () => {
    await expect(guardConPermisos(['reportes.ver']).canActivate(contexto('lector'))).rejects.toMatchObject({ constructor: ForbiddenException, status: 403 });
  });

  it('permite gestionar con ordenes.gestionar', async () => {
    await expect(guardConPermisos(['ordenes.gestionar']).canActivate(contexto('gestor'))).resolves.toBe(true);
  });
});
