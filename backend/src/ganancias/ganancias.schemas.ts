import { z } from 'zod';

const montoSchema = z.number().finite().min(0).max(99_999_999.99);
const fechaSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(
  (fecha) => !Number.isNaN(Date.parse(`${fecha}T12:00:00.000Z`)),
  { message: 'La fecha no es válida.' },
);

export const crearGananciaSchema = z.strictObject({
  clienteCodigo: z.string().regex(/^CL-\d{3,}$/),
  tecnicoCodigo: z.string().regex(/^TEC\d{3,}$/),
  trabajo: z.string().trim().min(3).max(500),
  cobrado: montoSchema,
  capital: montoSchema,
  fecha: fechaSchema,
  metodoPago: z.enum(['efectivo', 'qr', 'transferencia', 'tarjeta', 'otro']).optional().default('efectivo'),
});

export const consultarGananciasSchema = z.object({
  mes: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional(),
});

export const actualizarCapitalSchema = z.strictObject({ capital: montoSchema });
export const idTrabajoSchema = z.string().regex(/^\d+$/);

export type CrearGananciaDto = z.infer<typeof crearGananciaSchema>;
export type ConsultarGananciasDto = z.infer<typeof consultarGananciasSchema>;
export type ActualizarCapitalDto = z.infer<typeof actualizarCapitalSchema>;
