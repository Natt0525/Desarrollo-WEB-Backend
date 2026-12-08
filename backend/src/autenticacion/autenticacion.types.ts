import type { Request } from 'express';
import type { Usuario } from './autenticacion.entities.js';

export type SolicitudAutenticada = Request & {
  autenticacion?: { usuario: Usuario; sesionId: string; token: string };
};

export function contextoSolicitud(solicitud: Request) {
  return {
    ip: solicitud.ip || solicitud.socket.remoteAddress || 'desconocida',
    navegador: solicitud.get('user-agent')?.slice(0, 512) || null,
  };
}
