import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AutenticacionController, UsuariosController } from './autenticacion.controller.js';
import { DesafioCaptcha, Permiso, RegistroAcceso, Rol, SesionUsuario, TokenRestablecimiento, Usuario } from './autenticacion.entities.js';
import { AutenticacionGuard } from './autenticacion.guard.js';
import { AutenticacionService } from './autenticacion.service.js';
import { CorreoRecuperacionService } from './correo-recuperacion.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Usuario, Rol, Permiso, SesionUsuario, DesafioCaptcha, TokenRestablecimiento, RegistroAcceso])],
  controllers: [AutenticacionController, UsuariosController],
  providers: [AutenticacionService, CorreoRecuperacionService, { provide: APP_GUARD, useClass: AutenticacionGuard }],
})
export class AutenticacionModule {}
