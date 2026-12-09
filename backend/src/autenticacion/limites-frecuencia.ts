import { applyDecorators, UseGuards } from '@nestjs/common';
import { SkipThrottle, Throttle, hours, minutes, type ThrottlerGetTrackerFunction } from '@nestjs/throttler';
import { LimiteFrecuenciaGuard } from './limite-frecuencia.guard.js';

export const limitesAutenticacion = {
  captcha: { ip: { limit: 30, ttl: minutes(5) } },
  configurar: { ip: { limit: 5, ttl: hours(1) }, cuenta: { limit: 3, ttl: hours(1) } },
  login: { ip: { limit: 15, ttl: minutes(15) }, cuenta: { limit: 10, ttl: minutes(15) } },
  recuperacion: { ip: { limit: 5, ttl: minutes(15) }, cuenta: { limit: 3, ttl: minutes(15) } },
  restablecer: { ip: { limit: 10, ttl: minutes(15) }, cuenta: { limit: 5, ttl: minutes(15) } },
} as const;

const rastrearCuenta: ThrottlerGetTrackerFunction = (solicitud) => {
  const cuerpo = solicitud.body as Record<string, unknown> | undefined;
  const identificador = cuerpo?.usuario ?? cuerpo?.nombreUsuario ?? cuerpo?.token;
  if (typeof identificador !== 'string' || !identificador.trim()) return 'sin-identificador';
  return identificador.trim().toLocaleLowerCase('es');
};

type Limites = { ip: { limit: number; ttl: number }; cuenta?: { limit: number; ttl: number } };

export function LimitarAutenticacion(limites: Limites) {
  return applyDecorators(
    UseGuards(LimiteFrecuenciaGuard),
    ...(limites.cuenta
      ? [Throttle({ ip: limites.ip, cuenta: { ...limites.cuenta, getTracker: rastrearCuenta } })]
      : [SkipThrottle({ cuenta: true }), Throttle({ ip: limites.ip })]),
  );
}
