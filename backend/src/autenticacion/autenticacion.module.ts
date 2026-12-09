import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { minutes, ThrottlerModule } from '@nestjs/throttler';
import { AutenticacionController, UsuariosController } from './autenticacion.controller.js';
import { DesafioCaptcha, Permiso, RegistroAcceso, Rol, SesionUsuario, TokenRestablecimiento, Usuario } from './autenticacion.entities.js';
import { AutenticacionGuard } from './autenticacion.guard.js';
import { AutenticacionService } from './autenticacion.service.js';
import { CorreoRecuperacionService } from './correo-recuperacion.service.js';
import { LimiteFrecuenciaGuard } from './limite-frecuencia.guard.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Usuario, Rol, Permiso, SesionUsuario, DesafioCaptcha, TokenRestablecimiento, RegistroAcceso]),
    ThrottlerModule.forRoot([
      { name: 'ip', limit: 1_000, ttl: minutes(15) },
      { name: 'cuenta', limit: 1_000, ttl: minutes(15) },
    ]),
  ],
  controllers: [AutenticacionController, UsuariosController],
  providers: [AutenticacionService, CorreoRecuperacionService, LimiteFrecuenciaGuard, { provide: APP_GUARD, useClass: AutenticacionGuard }],
})
export class AutenticacionModule {}
