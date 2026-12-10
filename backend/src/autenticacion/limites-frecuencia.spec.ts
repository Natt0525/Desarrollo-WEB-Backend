import 'reflect-metadata';
import { StandardSchemaValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ThrottlerModule, minutes } from '@nestjs/throttler';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AutenticacionController } from './autenticacion.controller.js';
import { AutenticacionService } from './autenticacion.service.js';
import { LimiteFrecuenciaGuard } from './limite-frecuencia.guard.js';

describe('Límites de frecuencia de autenticación', () => {
  let app: INestApplication<App>;
  const servicio = {
    estado: vi.fn(() => ({ requiereConfiguracion: false })),
    crearCaptcha: vi.fn(() => ({ id: crypto.randomUUID(), pregunta: '¿Cuánto es 2 + 3?', expiraEnSegundos: 300 })),
    configurarPropietario: vi.fn((datos) => datos),
    login: vi.fn(() => ({ token: 'token-prueba', usuario: {} })),
    solicitarRecuperacion: vi.fn(() => ({ mensaje: 'Solicitud recibida.' })),
    restablecer: vi.fn(() => ({ mensaje: 'Contraseña actualizada.' })),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const modulo = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot([
        { name: 'ip', limit: 1_000, ttl: minutes(15) },
        { name: 'cuenta', limit: 1_000, ttl: minutes(15) },
      ])],
      controllers: [AutenticacionController],
      providers: [
        LimiteFrecuenciaGuard,
        { provide: AutenticacionService, useValue: servicio },
      ],
    }).compile();
    app = modulo.createNestApplication({ logger: false });
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    app.getHttpAdapter().getInstance().set('trust proxy', 1);
    await app.init();
  });

  afterEach(async () => app.close());

  function desde(ip: string) {
    return request(app.getHttpServer()).post('/autenticacion/recuperacion').set('X-Forwarded-For', ip);
  }

  it('limita recuperación por cuenta aunque cambie la IP', async () => {
    for (let intento = 1; intento <= 3; intento += 1) {
      const respuesta = await desde(`198.51.100.${intento}`).send({ usuario: 'Cuenta@Ejemplo.com' });
      expect(respuesta.status).toBe(201);
      expect(respuesta.headers['x-ratelimit-limit-cuenta']).toBe('3');
    }
    const bloqueada = await desde('198.51.100.99').send({ usuario: ' cuenta@ejemplo.COM ' });
    expect(bloqueada.status).toBe(429);
    expect(bloqueada.body.message).toMatch(/^Demasiadas solicitudes/);
    expect(Number(bloqueada.headers['retry-after-cuenta'])).toBeGreaterThan(0);
    expect(servicio.solicitarRecuperacion).toHaveBeenCalledTimes(3);
  });

  it('limita recuperación por IP aunque cambie la cuenta', async () => {
    for (let intento = 1; intento <= 5; intento += 1) {
      const respuesta = await desde('203.0.113.10').send({ usuario: `cuenta-${intento}` });
      expect(respuesta.status).toBe(201);
      expect(respuesta.headers['x-ratelimit-limit-ip']).toBe('5');
    }
    const bloqueada = await desde('203.0.113.10').send({ usuario: 'otra-cuenta' });
    expect(bloqueada.status).toBe(429);
    expect(servicio.solicitarRecuperacion).toHaveBeenCalledTimes(5);
  });

  it('limita la generación de CAPTCHA solo por IP', async () => {
    for (let intento = 1; intento <= 30; intento += 1) {
      await request(app.getHttpServer()).get('/autenticacion/captcha').set('X-Forwarded-For', '192.0.2.20').expect(200);
    }
    const bloqueada = await request(app.getHttpServer()).get('/autenticacion/captcha').set('X-Forwarded-For', '192.0.2.20').expect(429);
    expect(bloqueada.headers['x-ratelimit-limit-ip']).toBeUndefined();
    expect(Number(bloqueada.headers['retry-after-ip'])).toBeGreaterThan(0);
    await request(app.getHttpServer()).get('/autenticacion/captcha').set('X-Forwarded-For', '192.0.2.21').expect(200);
  });

  it('aplica límites diferenciados a login, bootstrap y restablecimiento', async () => {
    const login = { usuario: 'operador', contrasena: 'Clave123!', captchaId: crypto.randomUUID(), captchaRespuesta: '5', recordar: false };
    for (let intento = 1; intento <= 10; intento += 1) {
      await request(app.getHttpServer()).post('/autenticacion/login').set('X-Forwarded-For', `198.18.0.${intento}`).send(login).expect(201);
    }
    await request(app.getHttpServer()).post('/autenticacion/login').set('X-Forwarded-For', '198.18.0.20').send(login).expect(429);

    const configurar = { nombreUsuario: 'propietaria', correo: 'propietaria@example.test', contrasena: 'ClavePropietaria2026!', tokenConfiguracion: 'b'.repeat(32) };
    for (let intento = 1; intento <= 3; intento += 1) {
      await request(app.getHttpServer()).post('/autenticacion/configurar-propietario').set('X-Forwarded-For', `203.0.113.${intento}`).send(configurar).expect(201);
    }
    await request(app.getHttpServer()).post('/autenticacion/configurar-propietario').set('X-Forwarded-For', '203.0.113.50').send(configurar).expect(429);

    const restablecer = { token: 'a'.repeat(32), contrasena: 'ClaveRestablecida2026!' };
    for (let intento = 1; intento <= 5; intento += 1) {
      await request(app.getHttpServer()).post('/autenticacion/restablecer').set('X-Forwarded-For', `192.0.2.${intento}`).send(restablecer).expect(201);
    }
    await request(app.getHttpServer()).post('/autenticacion/restablecer').set('X-Forwarded-For', '192.0.2.100').send(restablecer).expect(429);
  });

  it('no limita las rutas de estado y sesión que no llevan el guard específico', async () => {
    for (let intento = 1; intento <= 40; intento += 1) {
      await request(app.getHttpServer()).get('/autenticacion/estado').set('X-Forwarded-For', '192.0.2.30').expect(200);
    }
    expect(servicio.estado).toHaveBeenCalledTimes(40);
  });
});
