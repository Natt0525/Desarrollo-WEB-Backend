import { Body, Controller, Get, Param, Patch, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { AutenticacionService } from './autenticacion.service.js';
import { Autenticado, Permisos } from './autenticacion.decorators.js';
import type { SolicitudAutenticada } from './autenticacion.types.js';
import { contextoSolicitud } from './autenticacion.types.js';
import { LimitarAutenticacion, limitesAutenticacion } from './limites-frecuencia.js';
import { cambiarEstadoUsuarioSchema, configurarPropietarioSchema, crearUsuarioSchema, idUsuarioSchema, loginSchema, restablecerSchema, solicitarRecuperacionSchema, type CambiarEstadoUsuarioDto, type ConfigurarPropietarioDto, type CrearUsuarioDto, type LoginDto, type RestablecerDto, type SolicitarRecuperacionDto } from './autenticacion.schemas.js';

@Controller('autenticacion')
export class AutenticacionController {
  constructor(private readonly autenticacion: AutenticacionService) {}
  @Get('estado') estado() { return this.autenticacion.estado(); }
  @Get('captcha') @LimitarAutenticacion(limitesAutenticacion.captcha) captcha() { return this.autenticacion.crearCaptcha(); }
  @Post('configurar-propietario') @LimitarAutenticacion(limitesAutenticacion.configurar) configurar(@Body({ schema: configurarPropietarioSchema }) datos: ConfigurarPropietarioDto) { return this.autenticacion.configurarPropietario(datos); }
  @Post('login') @LimitarAutenticacion(limitesAutenticacion.login) login(@Body({ schema: loginSchema }) datos: LoginDto, @Req() solicitud: Request) { return this.autenticacion.login(datos, contextoSolicitud(solicitud)); }
  @Get('sesion') @Autenticado() sesion(@Req() solicitud: SolicitudAutenticada) { return { usuario: this.autenticacion.presentarUsuario(solicitud.autenticacion!.usuario) }; }
  @Post('logout') @Autenticado() logout(@Req() solicitud: SolicitudAutenticada) { const auth = solicitud.autenticacion!; return this.autenticacion.cerrarSesion(auth.sesionId, auth.usuario, contextoSolicitud(solicitud)); }
  @Post('recuperacion') @LimitarAutenticacion(limitesAutenticacion.recuperacion) recuperar(@Body({ schema: solicitarRecuperacionSchema }) datos: SolicitarRecuperacionDto, @Req() solicitud: Request) { return this.autenticacion.solicitarRecuperacion(datos, contextoSolicitud(solicitud)); }
  @Post('restablecer') @LimitarAutenticacion(limitesAutenticacion.restablecer) restablecer(@Body({ schema: restablecerSchema }) datos: RestablecerDto, @Req() solicitud: Request) { return this.autenticacion.restablecer(datos, contextoSolicitud(solicitud)); }
}

@Controller('usuarios')
@Permisos('administracion.gestionar')
export class UsuariosController {
  constructor(private readonly autenticacion: AutenticacionService) {}
  @Get() listar() { return this.autenticacion.listarUsuarios(); }
  @Post() crear(@Body({ schema: crearUsuarioSchema }) datos: CrearUsuarioDto) { return this.autenticacion.crearUsuario(datos); }
  @Patch(':id/estado') cambiarEstado(
    @Param('id', { schema: idUsuarioSchema }) id: string,
    @Body({ schema: cambiarEstadoUsuarioSchema }) datos: CambiarEstadoUsuarioDto,
    @Req() solicitud: SolicitudAutenticada,
  ) { return this.autenticacion.cambiarEstadoUsuario(id, datos.activo, solicitud.autenticacion!.usuario.id); }
}
