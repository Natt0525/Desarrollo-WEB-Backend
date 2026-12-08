import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { SolicitudAutenticada } from './autenticacion.types.js';
import { META_AUTENTICADO, META_PERMISOS } from './autenticacion.decorators.js';
import { AutenticacionService } from './autenticacion.service.js';

@Injectable()
export class AutenticacionGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly autenticacion: AutenticacionService) {}
  async canActivate(contexto: ExecutionContext) {
    const permisos = this.reflector.getAllAndOverride<string[]>(META_PERMISOS, [contexto.getHandler(), contexto.getClass()]);
    const requiereSesion = this.reflector.getAllAndOverride<boolean>(META_AUTENTICADO, [contexto.getHandler(), contexto.getClass()]);
    if (!requiereSesion && !permisos?.length) return true;
    const solicitud = contexto.switchToHttp().getRequest<SolicitudAutenticada>();
    const encabezado = solicitud.headers.authorization;
    if (!encabezado?.startsWith('Bearer ')) throw new UnauthorizedException('Debes iniciar sesión.');
    const token = encabezado.slice(7).trim();
    const sesion = await this.autenticacion.autenticarToken(token);
    solicitud.autenticacion = { usuario: sesion.usuario, sesionId: sesion.id, token };
    if (permisos?.length) {
      const asignados = new Set(sesion.usuario.roles.flatMap((rol) => rol.permisos.map((permiso) => permiso.codigo)));
      if (!permisos.some((permiso) => asignados.has(permiso))) throw new ForbiddenException('No tienes permiso para realizar esta acción.');
    }
    return true;
  }
}
