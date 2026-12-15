import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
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
  ConsultarBitacoraDto,
  CrearUsuarioDto,
  LoginDto,
  RestablecerDto,
  SolicitarRecuperacionDto,
} from './autenticacion.schemas.js';
import { CorreoRecuperacionService } from './correo-recuperacion.service.js';
import { Tecnico } from '../tecnicos/tecnico.entity.js';
import {
  clasificarContrasena,
  derivarContrasena,
  generarToken,
  hashToken,
  tokensCoinciden,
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
    private readonly config: ConfigService,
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
    const tokenEsperado = this.config.get<string>('BOOTSTRAP_TOKEN', '');
    if (!tokenEsperado) {
      throw new ServiceUnavailableException('La configuración inicial no está habilitada. Define BOOTSTRAP_TOKEN en el backend.');
    }
    if (!tokensCoinciden(datos.tokenConfiguracion, tokenEsperado)) {
      throw new UnauthorizedException('El secreto de configuración inicial no es válido.');
    }
    const fortaleza = clasificarContrasena(datos.contrasena);
    if (fortaleza === 'debil') throw new BadRequestException('Usa una contraseña intermedia o fuerte con mayúsculas, minúsculas y números.');
    const hashContrasena = await derivarContrasena(datos.contrasena);

    return this.usuarios.manager.transaction(async (gestor) => {
      // La fila del rol serializa los intentos de bootstrap antes de comprobar la tabla de usuarios.
      const rol = await gestor.getRepository(Rol).createQueryBuilder('rol')
        .leftJoinAndSelect('rol.permisos', 'permiso')
        .where('rol.nombre = :nombre', { nombre: 'propietario' })
        .setLock('pessimistic_write')
        .getOne();
      if (!rol) throw new NotFoundException('El rol propietario no existe.');
      const usuarios = gestor.getRepository(Usuario);
      if ((await usuarios.count()) !== 0) throw new ConflictException('La cuenta propietaria ya fue configurada.');
      const usuario = await usuarios.save(usuarios.create({
        nombreUsuario: datos.nombreUsuario,
        correo: datos.correo || null,
        hashContrasena,
        fortalezaContrasena: fortaleza,
        intentosFallidos: 0,
        bloqueadoHasta: null,
        activo: true,
        ultimoAcceso: null,
        fechaBaja: null,
        roles: [rol],
      }));
      return this.presentarUsuario(usuario);
    });
  }

  async crearUsuario(datos: CrearUsuarioDto) {
    const fortaleza = clasificarContrasena(datos.contrasena);
    if (fortaleza === 'debil') throw new BadRequestException('Usa una contraseña intermedia o fuerte con mayúsculas, minúsculas y números.');
    const hashContrasena = await derivarContrasena(datos.contrasena);
    return this.usuarios.manager.transaction(async (gestor) => {
      const usuarios = gestor.getRepository(Usuario);
      const duplicado = await usuarios.createQueryBuilder('usuario')
        .where('LOWER(usuario.nombreUsuario) = LOWER(:nombre)', { nombre: datos.nombreUsuario })
        .orWhere(datos.correo ? 'LOWER(usuario.correo) = LOWER(:correo)' : '1 = 0', { correo: datos.correo })
        .getOne();
      if (duplicado) throw new ConflictException('El usuario o correo ya está registrado.');
      const rol = await gestor.getRepository(Rol).findOneBy({ nombre: datos.rol });
      if (!rol) throw new NotFoundException('El rol solicitado no existe.');
      let tecnico: Tecnico | null = null;
      if (datos.tecnicoCodigo) {
        tecnico = await gestor.getRepository(Tecnico).createQueryBuilder('tecnico')
          .where('tecnico.codigo = :codigo', { codigo: datos.tecnicoCodigo })
          .andWhere('tecnico.activo = true').andWhere('tecnico.fecha_baja IS NULL')
          .setLock('pessimistic_write').getOne();
        if (!tecnico) throw new NotFoundException('Técnico activo no encontrado.');
        if (tecnico.usuarioId) throw new ConflictException('Esta ficha técnica ya está vinculada a otra cuenta.');
      }
      const usuario = await usuarios.save(usuarios.create({
        nombreUsuario: datos.nombreUsuario,
        correo: datos.correo || null,
        hashContrasena,
        fortalezaContrasena: fortaleza,
        intentosFallidos: 0,
        bloqueadoHasta: null,
        activo: true,
        ultimoAcceso: null,
        fechaBaja: null,
        roles: [rol],
      }));
      if (tecnico) {
        tecnico.usuarioId = usuario.id;
        await gestor.getRepository(Tecnico).save(tecnico);
      }
      return this.presentarUsuario(usuario);
    });
  }

  async listarUsuarios() {
    return (await this.usuarios.find({ order: { nombreUsuario: 'ASC' } })).map((u) => this.presentarUsuario(u));
  }

  async listarBitacora(consulta: ConsultarBitacoraDto) {
    const query = this.registros.createQueryBuilder('registro')
      .leftJoinAndSelect('registro.usuario', 'usuario')
      .orderBy('registro.fechaEvento', 'DESC')
      .addOrderBy('registro.id', 'DESC');

    if (consulta.buscar) {
      query.andWhere(
        '(registro.usuarioIntentado LIKE :buscar OR usuario.nombreUsuario LIKE :buscar OR registro.direccionIp LIKE :buscar OR registro.navegador LIKE :buscar)',
        { buscar: `%${consulta.buscar}%` },
      );
    }
    if (consulta.evento) query.andWhere('registro.evento = :evento', { evento: consulta.evento });
    if (consulta.desde) {
      query.andWhere('registro.fechaEvento >= :desde', { desde: new Date(`${consulta.desde}T00:00:00.000Z`) });
    }
    if (consulta.hasta) {
      const inicioSiguienteDia = new Date(new Date(`${consulta.hasta}T00:00:00.000Z`).getTime() + 86_400_000);
      query.andWhere('registro.fechaEvento < :hasta', { hasta: inicioSiguienteDia });
    }

    const [registros, total] = await query
      .skip((consulta.pagina - 1) * consulta.limite)
      .take(consulta.limite)
      .getManyAndCount();

    return {
      registros: registros.map((registro) => ({
        id: registro.id,
        usuario: registro.usuario ? { id: registro.usuario.id, nombreUsuario: registro.usuario.nombreUsuario } : null,
        usuarioIntentado: registro.usuarioIntentado,
        evento: registro.evento,
        direccionIp: registro.direccionIp,
        navegador: registro.navegador,
        fechaEvento: registro.fechaEvento.toISOString(),
      })),
      paginacion: {
        pagina: consulta.pagina,
        limite: consulta.limite,
        total,
        totalPaginas: Math.max(1, Math.ceil(total / consulta.limite)),
      },
    };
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
      const permiteCodigoLocal = this.config.get<string>('ALLOW_LOCAL_RECOVERY_CODE', 'false') === 'true'
        && this.config.get<string>('NODE_ENV', 'development') !== 'production';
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
    const fortaleza = clasificarContrasena(datos.contrasena);
    if (fortaleza === 'debil') throw new BadRequestException('La nueva contraseña debe ser intermedia o fuerte.');
    const hashContrasena = await derivarContrasena(datos.contrasena);
    const ahora = new Date();
    await this.usuarios.manager.transaction(async (gestor) => {
      const tokens = gestor.getRepository(TokenRestablecimiento);
      const token = await tokens.createQueryBuilder('token')
        .innerJoinAndSelect('token.usuario', 'usuario')
        .where('token.hashToken = :hash', { hash: hashToken(datos.token) })
        .andWhere('token.fechaUso IS NULL')
        .andWhere('token.fechaExpiracion > :ahora', { ahora })
        .setLock('pessimistic_write')
        .getOne();
      if (!token) throw new BadRequestException('El código es inválido o venció.');
      token.usuario.hashContrasena = hashContrasena;
      token.usuario.fortalezaContrasena = fortaleza;
      token.usuario.intentosFallidos = 0;
      token.usuario.bloqueadoHasta = null;
      token.fechaUso = ahora;
      await gestor.getRepository(Usuario).save(token.usuario);
      await tokens.save(token);
      await gestor.getRepository(SesionUsuario).update(
        { usuarioId: token.usuarioId, fechaRevocacion: IsNull() },
        { fechaRevocacion: ahora },
      );
      await this.registrar(
        token.usuarioId,
        token.usuario.nombreUsuario,
        'recuperacion_completada',
        contexto,
        gestor.getRepository(RegistroAcceso),
      );
    });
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
