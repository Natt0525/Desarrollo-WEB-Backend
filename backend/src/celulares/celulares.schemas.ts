import { z } from 'zod';

const textoOpcional = (maximo: number) =>
  z.union([z.string().trim().max(maximo), z.literal('')]).optional();

const revisionSchema = z.strictObject({
  componente: z.enum(['Glass', 'Pantalla', 'Batería']),
  resultado: z.enum([
    'Original',
    'Cambiado',
    'Reparado',
    'Pendiente de verificar',
  ]),
  notas: textoOpcional(255),
});

const revisionesSchema = z.array(revisionSchema).length(3).superRefine((revisiones, contexto) => {
  const componentes = new Set(revisiones.map(({ componente }) => componente));
  if (componentes.size !== 3) {
    contexto.addIssue({
      code: 'custom',
      message: 'Debe existir una revisión para glass, pantalla y batería.',
    });
  }
});

const datosCelularSchema = z.strictObject({
  marca: z.string().trim().min(1).max(100),
  modelo: z.string().trim().min(1).max(160),
  imei: z.string().regex(/^\d{15}$/, 'El IMEI debe contener 15 dígitos.'),
  ram: z.string().trim().min(1).max(50),
  almacenamiento: z.string().trim().min(1).max(50),
  color: z.string().trim().min(1).max(80),
  estadoEstetico: z.string().trim().min(1).max(120),
  bateria: z.number().int().min(0).max(100).nullable().optional(),
  red: textoOpcional(80),
  accesorios: textoOpcional(255),
  garantia: textoOpcional(120),
  costo: z.number().min(0),
  precio: z.number().positive(),
  estado: z.enum(['Disponible', 'Reservado', 'Vendido']),
  notas: textoOpcional(65_535),
  revisiones: revisionesSchema,
});

export const crearCelularSchema = datosCelularSchema.extend({
  estado: z.enum(['Disponible', 'Reservado', 'Vendido']).default('Disponible'),
});
export const actualizarCelularSchema = datosCelularSchema
  .omit({ revisiones: true })
  .partial()
  .extend({ revisiones: revisionesSchema.optional() })
  .refine((datos) => Object.keys(datos).length > 0, {
    message: 'Envía al menos un campo para actualizar.',
  });

export const consultarCelularesSchema = z.object({
  buscar: z.string().trim().max(160).optional().default(''),
  estado: z.enum(['Disponible', 'Reservado', 'Vendido']).optional(),
  incluirInactivos: z
    .enum(['true', 'false'])
    .optional()
    .default('false')
    .transform((valor) => valor === 'true'),
});

export const codigoCelularSchema = z.string().regex(/^ZT-\d{4,}$/);

export type CrearCelularDto = z.infer<typeof crearCelularSchema>;
export type ActualizarCelularDto = z.infer<typeof actualizarCelularSchema>;
export type ConsultarCelularesDto = z.infer<typeof consultarCelularesSchema>;
