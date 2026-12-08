import { applyDecorators, SetMetadata } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';

export const META_PERMISOS = 'permisos_requeridos';
export const META_AUTENTICADO = 'requiere_autenticacion';
export const Permisos = (...permisos: string[]) => applyDecorators(SetMetadata(META_PERMISOS, permisos), ApiBearerAuth('sesion'));
export const Autenticado = () => applyDecorators(SetMetadata(META_AUTENTICADO, true), ApiBearerAuth('sesion'));
