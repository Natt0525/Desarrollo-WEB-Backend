import { z } from 'zod';

const telefonoSchema = z
  .string()
  .trim()
  .min(7)
  .max(30)
  .refine((telefono) => telefono.replace(/\D/g, '').length >= 7, {
    message: 'El teléfono debe contener al menos 7 dígitos.',
  });

const correoSchema = z.union([z.email().max(190), z.literal('')]).optional();

export const crearClienteSchema = z.strictObject({
  nombre: z.string().trim().min(3).max(160),
  telefono: telefonoSchema,
  correo: correoSchema,
  direccion: z.string().trim().max(255).optional(),
  modeloCelular: z.string().trim().max(160).optional(),
});

export const actualizarClienteSchema = crearClienteSchema
  .partial()
  .refine((datos) => Object.keys(datos).length > 0, {
    message: 'Envía al menos un campo para actualizar.',
  });

export const consultarClientesSchema = z.object({
  buscar: z.string().trim().max(160).optional().default(''),
  incluirInactivos: z
    .enum(['true', 'false'])
    .optional()
    .default('false')
    .transform((valor) => valor === 'true'),
});

export const codigoClienteSchema = z.string().regex(/^CL-\d{3,}$/);

export type CrearClienteDto = z.infer<typeof crearClienteSchema>;
export type ActualizarClienteDto = z.infer<typeof actualizarClienteSchema>;
export type ConsultarClientesDto = z.infer<typeof consultarClientesSchema>;
