import { Injectable } from '@nestjs/common';
import { ThrottlerException, ThrottlerGuard } from '@nestjs/throttler';
import type { ThrottlerLimitDetail } from '@nestjs/throttler';
import type { ExecutionContext } from '@nestjs/common';

@Injectable()
export class LimiteFrecuenciaGuard extends ThrottlerGuard {
  protected override async throwThrottlingException(
    _contexto: ExecutionContext,
    detalle: ThrottlerLimitDetail,
  ): Promise<void> {
    throw new ThrottlerException(
      `Demasiadas solicitudes. Intenta nuevamente en ${detalle.timeToBlockExpire} segundos.`,
    );
  }
}
