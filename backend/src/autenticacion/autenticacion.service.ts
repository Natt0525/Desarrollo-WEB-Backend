import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, MoreThan, Repository } from 'typeorm';
import {
  DesafioCaptcha,
  RegistroAcceso,
  Rol,
  SesionUsuario,
  TokenRestablecimiento,
  Usuario,
} from './autenticacion.entities.js';
import type {
  ConfigurarPropietarioDto,
  CrearUsuarioDto,
  LoginDto,
  RestablecerDto,
  SolicitarRecuperacionDto,
} from './autenticacion.schemas.js';
import { CorreoRecuperacionService } from './correo-recuperacion.service.js';
import {
  clasificarContrasena,
  derivarContrasena,
  generarToken,
  hashToken,
  verificarContrasena,
} from './seguridad.js';

type Contexto = { ip: string; navegador: string | null };

@Injectable()
export class AutenticacionService {
  private readonly logger = new Logger(AutenticacionService.name);

  constructor(
    @InjectRepository(Usuario) private readonly usuarios: Repository<Usuario>,
    @InjectRepository(Rol) private readonly roles: Repository<Rol>,
    @InjectRepository(SesionUsuario) private readonly sesiones: Repository<SesionUsuario>,
    @InjectRepository(DesafioCaptcha) private readonly captchas: Repository<DesafioCaptcha>,
    @InjectRepository(TokenRestablecimiento) private readonly tokens: Repository<TokenRestablecimiento>,
    @InjectRepository(RegistroAcceso) private readonly registros: Repository<RegistroAcceso>,
    private readonly correoRecuperacion: CorreoRecuperacionService,
  ) {}

  async estado() {
    return { requiereConfiguracion: (await this.usuarios.count()) === 0 };
  }

  async crearCaptcha() {
    const a = Math.floor(Math.random() * 8) + 2;
    const b = Math.floor(Math.random() * 8) + 1;
    const id = crypto.randomUUID();
    await this.captchas.save(this.captchas.create({
      id,
      hashRespuesta: hashToken(`${id}:${a + b}`),
      fechaExpiracion: new Date(Date.now() + 5 * 60_000),
      fechaUso: null,
    }));
    return { id, pregunta: `¿Cuánto es ${a} + ${b}?`, expiraEnSegundos: 300 };
  }

  async configurarPropietario(datos: ConfigurarPropietarioDto) {
    if ((await this.usuarios.count()) !== 0) throw new ConflictException('La cuenta propietaria ya fue configurada.');
    return this.crearUsuario({ ...datos, rol: 'propietario' });
  }

  async crearUsuario(datos: CrearUsuarioDto) {
    const fortaleza = clasificarContrasena(datos.contrasena);
    if (fortaleza === 'debil') throw new BadRequestException('Usa una contraseña intermedia o fuerte con mayúsculas, minúsculas y números.');
    const duplicado = await this.usuarios.createQueryBuilder('usuario')
      .where('LOWER(usuario.nombreUsuario) = LOWER(:nombre)', { nombre: datos.nombreUsuario })
      .orWhere(datos.correo ? 'LOWER(usuario.correo) = LOWER(:correo)' : '1 = 0', { correo: datos.correo })
      .getOne();
    if (duplicado) throw new ConflictException('El usuario o correo ya está registrado.');
    const rol = await this.roles.findOneBy({ nombre: datos.rol });
    if (!rol) throw new NotFoundException('El rol solicitado no existe.');
    const usuario = await this.usuarios.save(this.usuarios.create({
      nombreUsuario: datos.nombreUsuario,
      correo: datos.correo || null,
      hashContrasena: await derivarContrasena(datos.contrasena),
      fortalezaContrasena: fortaleza,
      intentosFallidos: 0,
      bloqueadoHasta: null,
      activo: true,
      ultimoAcceso: null,
      fechaBaja: null,
      roles: [rol],
    }));
    return this.presentarUsuario(usuario);
  }

  async listarUsuarios() {
    return (await this.usuarios.find({ order: { nombreUsuario: 'ASC' } })).map((u) => this.presentarUsuario(u));
  }

  async cambiarEstadoUsuario(id: string, activo: boolean, usuarioActualId: string) {
    const usuario = await this.usuarios.findOneBy({ id });
    if (!usuario) throw new NotFoundException('El usuario no existe.');
    if (!activo && usuario.id === usuarioActualId) {
      throw new BadRequestException('No puedes desactivar tu propia cuenta.');
    }
    usuario.activo = activo;
    usuario.fechaBaja = activo ? null : new Date();
    usuario.intentosFallidos = 0;
    usuario.bloqueadoHasta = null;
    await this.usuarios.save(usuario);
    if (!activo) {
      await this.sesiones.update({ usuarioId: usuario.id, fechaRevocacion: IsNull() }, { fechaRevocacion: new Date() });
    }
    return this.presentarUsuario(usuario);
  }

  async login(datos: LoginDto, contexto: Contexto) {
    await this.validarCaptcha(datos.captchaId, datos.captchaRespuesta);
    const resultado = await this.usuarios.manager.transaction(async (gestor) => {
      const usuarios = gestor.getRepository(Usuario);
      const registros = gestor.getRepository(RegistroAcceso);
      // Resolver el identificador sin bloquear un barrido por usuario/correo.
      // La lectura por clave primaria adquiere el bloqueo antes de leer el contador.
      const referencia = await usuarios.createQueryBuilder('usuario')
        .select('usuario.id')
        .where('LOWER(usuario.nombreUsuario) = LOWER(:valor)', { valor: datos.usuario })
        .orWhere('LOWER(usuario.correo) = LOWER(:valor)', { valor: datos.usuario })
        .getOne();
      const usuario = referencia ? await usuarios.findOne({
        where: { id: referencia.id },
        lock: { mode: 'pessimistic_write' },
        loadEagerRelations: false,
      }) : null;
      if (!usuario || !usuario.activo || usuario.fechaBaja) {
        await this.registrar(usuario?.id ?? null, datos.usuario, 'inicio_fallido', contexto, registros);
        return { error: new UnauthorizedException('Usuario o contraseña incorrectos.') };
      }
      // Se toma la hora después de esperar el bloqueo de la fila.
      const ahora = new Date();
      if (usuario.bloqueadoHasta && usuario.bloqueadoHasta > ahora) {
        await this.registrar(usuario.id, datos.usuario, 'inicio_fallido', contexto, registros);
        return { error: new HttpException(`Cuenta bloqueada temporalmente hasta ${usuario.bloqueadoHasta.toISOString()}.`, HttpStatus.LOCKED) };
      }
      const intentosPrevios = usuario.bloqueadoHasta ? 0 : usuario.intentosFallidos;
      if (!(await verificarContrasena(datos.contrasena, usuario.hashContrasena))) {
        const intentos = intentosPrevios + 1;
        const bloqueado = intentos >= 3;
        await usuarios.update(usuario.id, {
          intentosFallidos: bloqueado ? 0 : intentos,
          bloqueadoHasta: bloqueado ? new Date(Date.now() + 15 * 60_000) : null,
        });
        await this.registrar(usuario.id, datos.usuario, bloqueado ? 'bloqueo' : 'inicio_fallido', contexto, registros);
        return { error: bloqueado
          ? new HttpException('Cuenta bloqueada durante 15 minutos por tres intentos fallidos.', HttpStatus.LOCKED)
          : new UnauthorizedException(`Usuario o contraseña incorrectos. Quedan ${3 - intentos} intentos.`) };
      }
      await usuarios.update(usuario.id, { intentosFallidos: 0, bloqueadoHasta: null, ultimoAcceso: ahora });
      const token = generarToken();
      const sesiones = gestor.getRepository(SesionUsuario);
      await sesiones.save(sesiones.create({
        usuarioId: usuario.id,
        hashToken: hashToken(token),
        fechaExpiracion: new Date(Date.now() + (datos.recordar ? 30 : 1) * 24 * 60 * 60_000),
        fechaRevocacion: null,
        direccionIp: contexto.ip,
        navegador: contexto.navegador,
      }));
      await this.registrar(usuario.id, datos.usuario, 'inicio_exitoso', contexto, registros);
      const usuarioConRoles = await usuarios.findOneByOrFail({ id: usuario.id });
      return { token, usuario: this.presentarUsuario(usuarioConRoles) };
    });
    // Responder 401/423 después del commit: lanzar dentro revertiría el contador y la bitácora.
    if ('error' in resultado) throw resultado.error;
    return resultado;
  }

  async autenticarToken(token: string) {
    const sesion = await this.sesiones.findOne({
      where: { hashToken: hashToken(token), fechaRevocacion: IsNull(), fechaExpiracion: MoreThan(new Date()) },
    });
    if (!sesion || !sesion.usuario.activo || sesion.usuario.fechaBaja) throw new UnauthorizedException('La sesión no es válida o venció.');
    return sesion;
  }

  async cerrarSesion(sesionId: string, usuario: Usuario, contexto: Contexto) {
    await this.sesiones.update(sesionId, { fechaRevocacion: new Date() });
    await this.registrar(usuario.id, usuario.nombreUsuario, 'cierre_sesion', contexto);
    return { mensaje: 'Sesión cerrada.' };
  }

  async solicitarRecuperacion(datos: SolicitarRecuperacionDto, contexto: Contexto) {
    const usuario = await this.buscarUsuario(datos.usuario);
    let codigoRecuperacion: string | undefined;
    if (usuario?.activo && !usuario.fechaBaja) {
      const ahora = new Date();
      const tokenReciente = await this.tokens.findOne({
        where: {
          usuarioId: usuario.id,
          fechaUso: IsNull(),
          fechaExpiracion: MoreThan(new Date(ahora.getTime() + 14 * 60_000)),
        },
        order: { id: 'DESC' },
      });
      if (tokenReciente) {
        return { mensaje: 'Si la cuenta existe y tiene un correo registrado, recibirás un código válido durante 15 minutos.' };
      }
      const puedeEnviarCorreo = Boolean(usuario.correo && this.correoRecuperacion.estaConfigurado());
      const permiteCodigoLocal = process.env.NODE_ENV !== 'production';
      if (!puedeEnviarCorreo && !permiteCodigoLocal) {
        return { mensaje: 'Si la cuenta existe y tiene un correo registrado, recibirás un código válido durante 15 minutos.' };
      }
      const token = generarToken();
      await this.tokens.update({ usuarioId: usuario.id, fechaUso: IsNull() }, { fechaUso: ahora });
      const registroToken = await this.tokens.save(this.tokens.create({
        usuarioId: usuario.id,
        hashToken: hashToken(token),
        fechaExpiracion: new Date(Date.now() + 15 * 60_000),
        fechaUso: null,
      }));
      if (puedeEnviarCorreo) {
        try {
          await this.correoRecuperacion.enviarCodigo(usuario.correo!, token);
        } catch (error) {
          registroToken.fechaUso = new Date();
          await this.tokens.save(registroToken);
          this.logger.error('No se pudo enviar el correo de recuperación.', error instanceof Error ? error.stack : undefined);
          return { mensaje: 'Si la cuenta existe y tiene un correo registrado, recibirás un código válido durante 15 minutos.' };
        }
      } else {
        codigoRecuperacion = token;
      }
      await this.registrar(usuario.id, datos.usuario, 'recuperacion_solicitada', contexto);
    }
    return {
      mensaje: codigoRecuperacion
        ? 'Código local generado para desarrollo. Es válido durante 15 minutos.'
        : 'Si la cuenta existe y tiene un correo registrado, recibirás un código válido durante 15 minutos.',
      codigoRecuperacion,
    };
  }

  async restablecer(datos: RestablecerDto, contexto: Contexto) {
    const token = await this.tokens.findOne({
      where: { hashToken: hashToken(datos.token), fechaUso: IsNull(), fechaExpiracion: MoreThan(new Date()) },
      relations: { usuario: true },
    });
    if (!token) throw new BadRequestException('El código es inválido o venció.');
    const fortaleza = clasificarContrasena(datos.contrasena);
    if (fortaleza === 'debil') throw new BadRequestException('La nueva contraseña debe ser intermedia o fuerte.');
    token.usuario.hashContrasena = await derivarContrasena(datos.contrasena);
    token.usuario.fortalezaContrasena = fortaleza;
    token.usuario.intentosFallidos = 0;
    token.usuario.bloqueadoHasta = null;
    token.fechaUso = new Date();
    await this.usuarios.save(token.usuario);
    await this.tokens.save(token);
    await this.sesiones.update({ usuarioId: token.usuarioId, fechaRevocacion: IsNull() }, { fechaRevocacion: new Date() });
    await this.registrar(token.usuarioId, token.usuario.nombreUsuario, 'recuperacion_completada', contexto);
    return { mensaje: 'Contraseña actualizada. Ya puedes iniciar sesión.' };
  }

  presentarUsuario(usuario: Usuario) {
    const roles = usuario.roles.map((rol) => rol.nombre);
    const permisos = [...new Set(usuario.roles.flatMap((rol) => rol.permisos.map((p) => p.codigo)))];
    return { id: usuario.id, nombreUsuario: usuario.nombreUsuario, correo: usuario.correo, fortalezaContrasena: usuario.fortalezaContrasena, activo: usuario.activo, roles, permisos };
  }

  private async validarCaptcha(id: string, respuesta: string) {
    const captcha = await this.captchas.findOneBy({ id });
    const ahora = new Date();
    if (!captcha || captcha.fechaUso || captcha.fechaExpiracion <= ahora) throw new BadRequestException('El CAPTCHA venció. Solicita uno nuevo.');
    const consumo = await this.captchas.update(
      { id, fechaUso: IsNull(), fechaExpiracion: MoreThan(ahora) },
      { fechaUso: ahora },
    );
    if (consumo.affected !== 1) throw new BadRequestException('El CAPTCHA venció. Solicita uno nuevo.');
    if (captcha.hashRespuesta !== hashToken(`${id}:${respuesta.trim()}`)) throw new BadRequestException('La respuesta del CAPTCHA es incorrecta.');
  }

  private buscarUsuario(valor: string) {
    return this.usuarios.createQueryBuilder('usuario')
      .leftJoinAndSelect('usuario.roles', 'rol')
      .leftJoinAndSelect('rol.permisos', 'permiso')
      .where('LOWER(usuario.nombreUsuario) = LOWER(:valor)', { valor })
      .orWhere('LOWER(usuario.correo) = LOWER(:valor)', { valor })
      .getOne();
  }

  private async registrar(usuarioId: string | null, intentado: string | null, evento: RegistroAcceso['evento'], contexto: Contexto, registros = this.registros) {
    await registros.save(registros.create({ usuarioId, usuarioIntentado: intentado, evento, direccionIp: contexto.ip, navegador: contexto.navegador, fechaEvento: new Date() }));
  }
}
