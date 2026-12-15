import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { minutes, ThrottlerModule } from '@nestjs/throttler';
import { AutenticacionController, UsuariosController } from './autenticacion.controller.js';
import { DesafioCaptcha, Permiso, RegistroAcceso, Rol, SesionUsuario, TokenRestablecimiento, Usuario } from './autenticacion.entities.js';
import { AutenticacionGuard } from './autenticacion.guard.js';
import { AutenticacionService } from './autenticacion.service.js';
import { CorreoRecuperacionService } from './correo-recuperacion.service.js';
import { LimiteFrecuenciaGuard } from './limite-frecuencia.guard.js';
import { BitacoraAccesosController } from './bitacora-accesos.controller.js';
import { Tecnico } from '../tecnicos/tecnico.entity.js';

@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forFeature([Usuario, Rol, Permiso, SesionUsuario, DesafioCaptcha, TokenRestablecimiento, RegistroAcceso, Tecnico]),
    ThrottlerModule.forRoot([
      { name: 'ip', limit: 1_000, ttl: minutes(15) },
      { name: 'cuenta', limit: 1_000, ttl: minutes(15) },
    ]),
  ],
  controllers: [AutenticacionController, UsuariosController, BitacoraAccesosController],
  providers: [AutenticacionService, CorreoRecuperacionService, LimiteFrecuenciaGuard, { provide: APP_GUARD, useClass: AutenticacionGuard }],
})
export class AutenticacionModule {}
