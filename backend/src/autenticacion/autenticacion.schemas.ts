import { z } from 'zod';

const contrasena = z.string().min(10, 'La contraseña debe tener al menos 10 caracteres.').max(128);

export const loginSchema = z.object({
  usuario: z.string().trim().min(1).max(190),
  contrasena: z.string().min(1).max(128),
  captchaId: z.string().uuid(),
  captchaRespuesta: z.string().trim().min(1).max(12),
  recordar: z.boolean().optional().default(false),
});

const crearUsuarioBaseSchema = z.object({
  nombreUsuario: z.string().trim().min(3).max(80).regex(/^[a-zA-Z0-9._-]+$/, 'El usuario contiene caracteres no permitidos.'),
  correo: z.string().trim().email().max(190).nullable().optional(),
  contrasena,
  rol: z.enum(['propietario', 'editor', 'redactor', 'tecnico']),
  tecnicoCodigo: z.string().regex(/^TEC\d{3,}$/).optional(),
});

export const crearUsuarioSchema = crearUsuarioBaseSchema.superRefine((datos, contexto) => {
  if (datos.rol === 'tecnico' && !datos.tecnicoCodigo) {
    contexto.addIssue({ code: 'custom', path: ['tecnicoCodigo'], message: 'Selecciona la ficha técnica que corresponde a esta cuenta.' });
  }
  if (datos.rol !== 'tecnico' && datos.tecnicoCodigo) {
    contexto.addIssue({ code: 'custom', path: ['tecnicoCodigo'], message: 'La ficha técnica solo corresponde a una cuenta de técnico.' });
  }
});

export const cambiarEstadoUsuarioSchema = z.object({ activo: z.boolean() });
export const idUsuarioSchema = z.string().regex(/^\d+$/, 'El identificador de usuario no es valido.');

export const configurarPropietarioSchema = crearUsuarioBaseSchema.omit({ rol: true, tecnicoCodigo: true }).extend({
  tokenConfiguracion: z.string().min(32, 'El secreto de configuración debe tener al menos 32 caracteres.').max(512),
});
export const solicitarRecuperacionSchema = z.object({ usuario: z.string().trim().min(1).max(190) });
export const restablecerSchema = z.object({ token: z.string().min(32).max(200), contrasena });
export const eventosAcceso = ['inicio_exitoso', 'inicio_fallido', 'cierre_sesion', 'bloqueo', 'recuperacion_solicitada', 'recuperacion_completada'] as const;
export const consultarBitacoraSchema = z.object({
  pagina: z.coerce.number().int().min(1).default(1),
  limite: z.coerce.number().int().min(1).max(100).default(25),
  buscar: z.string().trim().max(190).optional().default(''),
  evento: z.enum(eventosAcceso).optional(),
  desde: z.iso.date().optional(),
  hasta: z.iso.date().optional(),
}).refine((datos) => !datos.desde || !datos.hasta || datos.desde <= datos.hasta, {
  message: 'La fecha inicial no puede ser posterior a la fecha final.',
  path: ['hasta'],
});

export type LoginDto = z.infer<typeof loginSchema>;
export type CrearUsuarioDto = z.infer<typeof crearUsuarioSchema>;
export type CambiarEstadoUsuarioDto = z.infer<typeof cambiarEstadoUsuarioSchema>;
export type ConfigurarPropietarioDto = z.infer<typeof configurarPropietarioSchema>;
export type SolicitarRecuperacionDto = z.infer<typeof solicitarRecuperacionSchema>;
export type RestablecerDto = z.infer<typeof restablecerSchema>;
export type ConsultarBitacoraDto = z.infer<typeof consultarBitacoraSchema>;
