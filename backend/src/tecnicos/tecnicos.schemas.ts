import { z } from 'zod';

export const especialidadesTecnicas = [
  'Microsoldadura',
  'Hardware',
  'Software',
] as const;

export const crearTecnicoSchema = z.strictObject({
  nombre: z.string().trim().min(3).max(160),
  cargo: z.string().trim().min(3).max(100),
  especialidad: z.enum(especialidadesTecnicas),
  turno: z.string().trim().max(80).optional(),
});

export const actualizarTecnicoSchema = crearTecnicoSchema
  .partial()
  .refine((datos) => Object.keys(datos).length > 0, {
    message: 'Envía al menos un campo para actualizar.',
  });

export const consultarTecnicosSchema = z.object({
  buscar: z.string().trim().max(160).optional().default(''),
  incluirInactivos: z
    .enum(['true', 'false'])
    .optional()
    .default('false')
    .transform((valor) => valor === 'true'),
});

export const codigoTecnicoSchema = z.string().regex(/^TEC\d{3,}$/);

export type EspecialidadTecnica = (typeof especialidadesTecnicas)[number];
export type CrearTecnicoDto = z.infer<typeof crearTecnicoSchema>;
export type ActualizarTecnicoDto = z.infer<typeof actualizarTecnicoSchema>;
export type ConsultarTecnicosDto = z.infer<typeof consultarTecnicosSchema>;
