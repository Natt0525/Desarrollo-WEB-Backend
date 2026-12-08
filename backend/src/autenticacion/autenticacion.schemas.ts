import { z } from 'zod';

const contrasena = z.string().min(10, 'La contraseña debe tener al menos 10 caracteres.').max(128);

export const loginSchema = z.object({
  usuario: z.string().trim().min(1).max(190),
  contrasena: z.string().min(1).max(128),
  captchaId: z.string().uuid(),
  captchaRespuesta: z.string().trim().min(1).max(12),
  recordar: z.boolean().optional().default(false),
});

export const crearUsuarioSchema = z.object({
  nombreUsuario: z.string().trim().min(3).max(80).regex(/^[a-zA-Z0-9._-]+$/, 'El usuario contiene caracteres no permitidos.'),
  correo: z.string().trim().email().max(190).nullable().optional(),
  contrasena,
  rol: z.enum(['propietario', 'editor', 'redactor', 'tecnico']),
});

export const cambiarEstadoUsuarioSchema = z.object({ activo: z.boolean() });
export const idUsuarioSchema = z.string().regex(/^\d+$/, 'El identificador de usuario no es valido.');

export const configurarPropietarioSchema = crearUsuarioSchema.omit({ rol: true });
export const solicitarRecuperacionSchema = z.object({ usuario: z.string().trim().min(1).max(190) });
export const restablecerSchema = z.object({ token: z.string().min(32).max(200), contrasena });

export type LoginDto = z.infer<typeof loginSchema>;
export type CrearUsuarioDto = z.infer<typeof crearUsuarioSchema>;
export type CambiarEstadoUsuarioDto = z.infer<typeof cambiarEstadoUsuarioSchema>;
export type ConfigurarPropietarioDto = z.infer<typeof configurarPropietarioSchema>;
export type SolicitarRecuperacionDto = z.infer<typeof solicitarRecuperacionSchema>;
export type RestablecerDto = z.infer<typeof restablecerSchema>;
