import { z } from 'zod';

const textoOpcional = (maximo: number) =>
  z.union([z.string().trim().max(maximo), z.literal('')]).optional();

const compatibilidadSchema = z.strictObject({
  marca: z.string().trim().min(1).max(100),
  modelo: z.string().trim().min(1).max(160),
  codigoModelo: textoOpcional(100),
});

const datosPantallaSchema = z.strictObject({
  marca: z.string().trim().min(1).max(100),
  modelo: z.string().trim().min(1).max(160),
  tecnologia: z.enum(['LCD', 'Incell', 'AMOLED']),
  tieneMarco: z.boolean(),
  panelOriginal: z.boolean(),
  calidad: z.string().trim().min(1).max(120),
  stock: z.number().int().min(0),
  precio: z.number().positive(),
  costo: z.number().min(0),
  proveedor: z.string().trim().min(1).max(160),
  garantia: textoOpcional(255),
  ubicacion: textoOpcional(120),
  notas: textoOpcional(65_535),
  compatibilidades: z.array(compatibilidadSchema).min(1).max(50),
});

export const crearPantallaSchema = datosPantallaSchema;
export const actualizarPantallaSchema = datosPantallaSchema
  .omit({ stock: true, compatibilidades: true })
  .partial()
  .extend({ compatibilidades: z.array(compatibilidadSchema).min(1).max(50).optional() })
  .refine((datos) => Object.keys(datos).length > 0, {
    message: 'Envía al menos un campo para actualizar.',
  });
export const ajustarStockSchema = z.strictObject({
  stock: z.number().int().min(0),
});
export const consultarPantallasSchema = z.object({
  buscar: z.string().trim().max(160).optional().default(''),
  tecnologia: z.enum(['LCD', 'Incell', 'AMOLED']).optional(),
  incluirInactivos: z
    .enum(['true', 'false'])
    .optional()
    .default('false')
    .transform((valor) => valor === 'true'),
});
export const codigoPantallaSchema = z.string().regex(/^PT-\d{4,}$/);

export type CrearPantallaDto = z.infer<typeof crearPantallaSchema>;
export type ActualizarPantallaDto = z.infer<typeof actualizarPantallaSchema>;
export type AjustarStockDto = z.infer<typeof ajustarStockSchema>;
export type ConsultarPantallasDto = z.infer<typeof consultarPantallasSchema>;
