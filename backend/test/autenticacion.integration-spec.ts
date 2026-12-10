import 'reflect-metadata';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { loadEnvFile } from 'node:process';
import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { createConnection, type Connection } from 'mysql2/promise';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AutenticacionModule } from '../src/autenticacion/autenticacion.module.js';
import { AutenticacionService } from '../src/autenticacion/autenticacion.service.js';
import { DesafioCaptcha, RegistroAcceso, SesionUsuario, Usuario } from '../src/autenticacion/autenticacion.entities.js';
import { CorreoRecuperacionService } from '../src/autenticacion/correo-recuperacion.service.js';
import { verificarContrasena } from '../src/autenticacion/seguridad.js';
import { LimiteFrecuenciaGuard } from '../src/autenticacion/limite-frecuencia.guard.js';
import { DatabaseHealthController } from '../src/database/database-health.controller.js';

// Prueba optativa sobre una base nueva por ejecución; nunca reutiliza DB_DATABASE.
// Aplica SQL versionado sin synchronize y elimina únicamente la base que acaba de crear.
describe('Autenticación HTTP con transacciones reales', () => {
  const basePrueba = `zion_auth_test_${randomBytes(8).toString('hex')}`;
  const instante = new Date('2026-12-08T12:00:00.000Z');
  const clave = 'PruebaIntegracion2026!';
  const navegador = 'ZionAuthIntegration/1.0';
  const tokenBootstrap = 'bootstrap-integracion-zion-2026-seguro';
  let conexion: Connection | undefined;
  let creada = false;
  let app: INestApplication<App> | undefined;
  let bd: DataSource;
  let servicio: AutenticacionService;
  let usuario: { id: string; nombreUsuario: string; correo: string | null };

  beforeAll(async () => {
    try { loadEnvFile('.env'); } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
    if (!process.env.DB_HOST || !process.env.DB_USERNAME) throw new Error('Configura DB_HOST y DB_USERNAME en el entorno de pruebas.');
    process.env.NODE_ENV = 'test';
    process.env.BOOTSTRAP_TOKEN = tokenBootstrap;
    process.env.ALLOW_LOCAL_RECOVERY_CODE = 'true';
    expect(basePrueba).not.toBe(process.env.DB_DATABASE);
    const configuracion = {
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD || '',
      timezone: 'Z',
    };
    conexion = await createConnection({ ...configuracion, multipleStatements: true });
    await conexion.query(`CREATE DATABASE \`${basePrueba}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    creada = true;
    console.info(`Base aislada de autenticación: ${basePrueba}`);
    await conexion.query(`USE \`${basePrueba}\``);
    for (const archivo of ['001_esquema_inicial.sql', '004_autenticacion_sesiones.sql']) {
      const original = await readFile(new URL(`../database/migrations-es/${archivo}`, import.meta.url), 'utf8');
      // El USE histórico está fijado a la base de desarrollo: retirarlo es obligatorio.
      expect(original.match(/^USE bdtecnico2;\r?$/gm)).toHaveLength(1);
      const sql = original.replace(/^USE bdtecnico2;\r?$/gm, '');
      expect(sql).not.toMatch(/^\s*(USE|CREATE DATABASE|DROP DATABASE)\b/im);
      const [filas] = await conexion.query('SELECT DATABASE() AS nombre');
      expect((filas as { nombre: string }[])[0].nombre).toBe(basePrueba);
      await conexion.query(sql);
    }
    const modulo = await Test.createTestingModule({
      imports: [TypeOrmModule.forRoot({
        type: 'mysql', host: configuracion.host, port: configuracion.port,
        username: configuracion.user, password: configuracion.password,
        database: basePrueba, timezone: 'Z', charset: 'utf8mb4',
        autoLoadEntities: true, synchronize: false, retryAttempts: 0,
      }), AutenticacionModule],
      controllers: [DatabaseHealthController],
    }).overrideProvider(CorreoRecuperacionService).useValue({
      estaConfigurado: () => false,
      enviarCodigo: () => { throw new Error('Esta prueba no debe enviar correos.'); },
    }).overrideGuard(LimiteFrecuenciaGuard).useValue({ canActivate: () => true }).compile();
    app = modulo.createNestApplication({ logger: false });
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();
    bd = app.get(DataSource);
    servicio = app.get(AutenticacionService);
    const salud = await request(app.getHttpServer()).get('/health/database').expect(200);
    expect(salud.body).toMatchObject({ status: 'ok', database: basePrueba });
  });

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(instante);
    const sufijo = randomBytes(6).toString('hex');
    usuario = await servicio.crearUsuario({ nombreUsuario: `prueba_${sufijo}`, correo: `${sufijo}@example.test`, contrasena: clave, rol: 'propietario' });
  });
  afterEach(() => vi.useRealTimers());
  afterAll(async () => {
    vi.useRealTimers();
    try { await app?.close(); } finally {
      try {
        if (creada && conexion) {
          // Nunca borrar una base preexistente o un nombre recibido desde el entorno.
          expect(basePrueba).toMatch(/^zion_auth_test_[a-f0-9]{16}$/);
          expect(basePrueba).not.toBe(process.env.DB_DATABASE);
          await conexion.query(`DROP DATABASE \`${basePrueba}\``);
        }
      } finally { await conexion?.end(); }
    }
  });

  async function desafio() {
    const respuesta = await request(app!.getHttpServer()).get('/autenticacion/captcha').expect(200);
    const captcha = respuesta.body as { id: string; pregunta: string };
    const numeros = captcha.pregunta.match(/\d+/g)!.map(Number);
    return { captchaId: captcha.id, captchaRespuesta: String(numeros[0] + numeros[1]) };
  }
  async function ingresar(contrasena = clave, nombre = usuario.nombreUsuario, captcha?: Awaited<ReturnType<typeof desafio>>) {
    return request(app!.getHttpServer()).post('/autenticacion/login')
      .set('User-Agent', navegador)
      .send({ usuario: nombre, contrasena, recordar: false, ...(captcha ?? await desafio()) });
  }
  const estado = () => bd.getRepository(Usuario).findOneByOrFail({ id: usuario.id });
  const bitacora = () => bd.getRepository(RegistroAcceso).find({ where: { usuarioId: usuario.id }, order: { id: 'ASC' } });
  const sesiones = () => bd.getRepository(SesionUsuario).countBy({ usuarioId: usuario.id });
  async function bloquear() {
    expect((await ingresar('incorrecta')).status).toBe(401);
    expect((await ingresar('incorrecta')).status).toBe(401);
    expect((await ingresar('incorrecta')).status).toBe(423);
  }

  it('protege y serializa la creación de la primera cuenta propietaria', async () => {
    await bd.getRepository(Usuario).delete({ id: usuario.id });
    const base = { correo: 'bootstrap@example.test', contrasena: clave, tokenConfiguracion: tokenBootstrap };
    await request(app!.getHttpServer()).post('/autenticacion/configurar-propietario')
      .send({ ...base, nombreUsuario: 'intruso', tokenConfiguracion: 'x'.repeat(32) })
      .expect(401);
    expect(await bd.getRepository(Usuario).count()).toBe(0);

    const respuestas = await Promise.all([
      request(app!.getHttpServer()).post('/autenticacion/configurar-propietario').send({ ...base, nombreUsuario: 'propietaria_uno' }),
      request(app!.getHttpServer()).post('/autenticacion/configurar-propietario').send({ ...base, nombreUsuario: 'propietaria_dos', correo: 'bootstrap-dos@example.test' }),
    ]);
    expect(respuestas.map(({ status }) => status).sort((a, b) => a - b)).toEqual([201, 409]);
    expect(await bd.getRepository(Usuario).count()).toBe(1);
  });

  it('consume el código de recuperación una sola vez bajo concurrencia', async () => {
    const sesion = await ingresar();
    expect(sesion.status).toBe(201);
    const solicitud = await request(app!.getHttpServer()).post('/autenticacion/recuperacion')
      .set('User-Agent', navegador)
      .send({ usuario: usuario.nombreUsuario })
      .expect(201);
    const codigo = solicitud.body.codigoRecuperacion as string;
    expect(codigo).toHaveLength(43);

    const claves = ['NuevaSegura2026!Uno', 'NuevaSegura2026!Dos'];
    const respuestas = await Promise.all(claves.map((contrasena) =>
      request(app!.getHttpServer()).post('/autenticacion/restablecer')
        .set('User-Agent', navegador)
        .send({ token: codigo, contrasena }),
    ));
    expect(respuestas.map(({ status }) => status).sort((a, b) => a - b)).toEqual([201, 400]);
    const actualizado = await estado();
    const coincidencias = await Promise.all(claves.map((contrasena) => verificarContrasena(contrasena, actualizado.hashContrasena)));
    expect(coincidencias.filter(Boolean)).toHaveLength(1);
    expect(await bd.getRepository(SesionUsuario).findOneByOrFail({ usuarioId: usuario.id })).toMatchObject({ fechaRevocacion: instante });
    expect((await bitacora()).filter(({ evento }) => evento === 'recuperacion_completada')).toHaveLength(1);
  });

  it('consulta la bitácora con filtros, fecha y paginación protegida', async () => {
    await request(app!.getHttpServer()).get('/bitacora-accesos').expect(401);
    const acceso = await ingresar();
    expect(acceso.status).toBe(201);
    const respuesta = await request(app!.getHttpServer())
      .get('/bitacora-accesos')
      .query({ buscar: usuario.nombreUsuario, evento: 'inicio_exitoso', desde: '2026-12-08', hasta: '2026-12-08', pagina: 1, limite: 1 })
      .auth(acceso.body.token as string, { type: 'bearer' })
      .expect(200);
    expect(respuesta.body.paginacion).toMatchObject({ pagina: 1, limite: 1, total: 1, totalPaginas: 1 });
    expect(respuesta.body.registros).toHaveLength(1);
    expect(respuesta.body.registros[0]).toMatchObject({
      usuario: { id: usuario.id, nombreUsuario: usuario.nombreUsuario },
      usuarioIntentado: usuario.nombreUsuario,
      evento: 'inicio_exitoso',
      navegador,
    });
    expect(respuesta.body.registros[0].fechaEvento).toBe(instante.toISOString());
  });

  it('persiste tres fallos, bloquea 15 minutos exactos y registra ingreso y salida', async () => {
    for (const contador of [1, 2]) {
      const respuesta = await ingresar('incorrecta');
      expect(respuesta.status).toBe(401);
      expect(respuesta.body.message).toContain(`Quedan ${3 - contador} intentos`);
      expect(await estado()).toMatchObject({ intentosFallidos: contador, bloqueadoHasta: null });
    }
    expect((await ingresar('incorrecta')).status).toBe(423);
    const vencimiento = new Date(instante.getTime() + 15 * 60_000);
    expect(await estado()).toMatchObject({ intentosFallidos: 0, bloqueadoHasta: vencimiento });
    expect(await sesiones()).toBe(0);
    vi.setSystemTime(vencimiento.getTime() - 1);
    expect((await ingresar()).status).toBe(423);
    expect((await estado()).bloqueadoHasta).toEqual(vencimiento);
    expect(await sesiones()).toBe(0);
    vi.setSystemTime(vencimiento);
    const acceso = await ingresar();
    expect(acceso.status).toBe(201);
    expect(acceso.body.usuario.roles).toContain('propietario');
    expect(acceso.body.usuario.permisos).toContain('administracion.gestionar');
    expect(await estado()).toMatchObject({ intentosFallidos: 0, bloqueadoHasta: null, ultimoAcceso: vencimiento });
    await request(app!.getHttpServer()).get('/autenticacion/sesion').auth(acceso.body.token as string, { type: 'bearer' }).expect(200);
    await request(app!.getHttpServer()).post('/autenticacion/logout').auth(acceso.body.token as string, { type: 'bearer' }).set('User-Agent', navegador).expect(201);
    await request(app!.getHttpServer()).get('/autenticacion/sesion').auth(acceso.body.token as string, { type: 'bearer' }).expect(401);
    const eventos = await bitacora();
    expect(eventos.map(e => e.evento)).toEqual(['inicio_fallido', 'inicio_fallido', 'bloqueo', 'inicio_fallido', 'inicio_exitoso', 'cierre_sesion']);
    for (const evento of eventos) {
      expect(evento).toMatchObject({ usuarioId: usuario.id, usuarioIntentado: usuario.nombreUsuario, navegador });
      expect(evento.direccionIp).toMatch(/127\.0\.0\.1|::1/);
      expect(evento.fechaEvento).toBeInstanceOf(Date);
    }
    expect(eventos[2].fechaEvento).toEqual(instante);
    expect(eventos[4].fechaEvento).toEqual(vencimiento);
    expect(eventos[5].fechaEvento).toEqual(vencimiento);
  });

  it('reinicia los fallos con una contraseña correcta antes del tercer intento', async () => {
    await ingresar('incorrecta');
    await ingresar('incorrecta');
    expect((await ingresar(clave, usuario.correo!.toUpperCase())).status).toBe(201);
    expect(await estado()).toMatchObject({ intentosFallidos: 0, bloqueadoHasta: null });
    expect((await ingresar('incorrecta')).status).toBe(401);
    expect((await estado()).intentosFallidos).toBe(1);
  });

  it.each([3, 6])('no pierde incrementos con %i intentos concurrentes por usuario y correo', async (cantidad) => {
    const captchas = await Promise.all(Array.from({ length: cantidad }, () => desafio()));
    const respuestas = await Promise.all(captchas.map((captcha, i) => ingresar('incorrecta', i % 2 ? usuario.correo!.toUpperCase() : usuario.nombreUsuario, captcha)));
    expect(respuestas.map(r => r.status).sort((a, b) => a - b)).toEqual([401, 401, ...Array<number>(cantidad - 2).fill(423)]);
    expect(await estado()).toMatchObject({ intentosFallidos: 0, bloqueadoHasta: new Date(instante.getTime() + 15 * 60_000) });
    const eventos = await bitacora();
    expect(eventos).toHaveLength(cantidad);
    expect(eventos.filter(e => e.evento === 'bloqueo')).toHaveLength(1);
    expect(await sesiones()).toBe(0);
  });

  it('abre un nuevo ciclo de intentos al vencer el bloqueo incluso con clave incorrecta', async () => {
    await bloquear();
    vi.setSystemTime(instante.getTime() + 15 * 60_000);
    expect((await ingresar('incorrecta')).status).toBe(401);
    expect(await estado()).toMatchObject({ intentosFallidos: 1, bloqueadoHasta: null });
  });

  it('consume un CAPTCHA una sola vez ante solicitudes simultáneas', async () => {
    const captcha = await desafio();
    const respuestas = await Promise.all(Array.from({ length: 3 }, () => ingresar('incorrecta', usuario.nombreUsuario, captcha)));
    expect(respuestas.map(r => r.status).sort((a, b) => a - b)).toEqual([400, 400, 401]);
    expect((await estado()).intentosFallidos).toBe(1);
    expect(await bitacora()).toHaveLength(1);
  });

  it('un CAPTCHA incorrecto o vencido no consume intentos de contraseña', async () => {
    const captcha = await desafio();
    expect((await ingresar('incorrecta', usuario.nombreUsuario, { ...captcha, captchaRespuesta: '999' })).status).toBe(400);
    expect((await ingresar('incorrecta', usuario.nombreUsuario, captcha)).status).toBe(400);
    const vencido = await desafio();
    vi.setSystemTime(instante.getTime() + 5 * 60_000);
    expect((await ingresar('incorrecta', usuario.nombreUsuario, vencido)).status).toBe(400);
    expect((await estado()).intentosFallidos).toBe(0);
    expect(await bitacora()).toHaveLength(0);
    expect(await sesiones()).toBe(0);
  });

  it('registra accesos denegados de usuarios inexistentes e inactivos sin crear sesiones', async () => {
    const nombreInexistente = `inexistente_${randomBytes(6).toString('hex')}`;
    expect((await ingresar(clave, nombreInexistente)).status).toBe(401);
    const desconocido = await bd.getRepository(RegistroAcceso).findOneByOrFail({ usuarioIntentado: nombreInexistente });
    expect(desconocido).toMatchObject({ usuarioId: null, evento: 'inicio_fallido', navegador, fechaEvento: instante });
    await bd.getRepository(Usuario).update(usuario.id, { activo: false });
    expect((await ingresar()).status).toBe(401);
    expect(await bitacora()).toHaveLength(1);
    expect(await sesiones()).toBe(0);
  });

  it.each(['incorrecta', clave])('revierte contador y sesión si falla la bitácora (%s)', async (contrasena) => {
    await ingresar('incorrecta');
    await conexion!.query(`CREATE TRIGGER rechazar_bitacora BEFORE INSERT ON registros_acceso FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Fallo de prueba'`);
    try {
      const respuesta = await ingresar(contrasena);
      expect(respuesta.status).toBe(500);
      expect(await estado()).toMatchObject({ intentosFallidos: 1, bloqueadoHasta: null, ultimoAcceso: null });
      expect(await sesiones()).toBe(0);
      expect(await bitacora()).toHaveLength(1);
    } finally { await conexion!.query('DROP TRIGGER rechazar_bitacora'); }
  });

  it('conserva el consumo del CAPTCHA aunque se revierta la transacción de acceso', async () => {
    const captcha = await desafio();
    await conexion!.query(`CREATE TRIGGER rechazar_bitacora BEFORE INSERT ON registros_acceso FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Fallo de prueba'`);
    try { expect((await ingresar(clave, usuario.nombreUsuario, captcha)).status).toBe(500); }
    finally { await conexion!.query('DROP TRIGGER rechazar_bitacora'); }
    expect((await bd.getRepository(DesafioCaptcha).findOneByOrFail({ id: captcha.captchaId })).fechaUso).toEqual(instante);
    expect((await ingresar(clave, usuario.nombreUsuario, captcha)).status).toBe(400);
  });
});
