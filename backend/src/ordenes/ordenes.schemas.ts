import { z } from 'zod';

const opcional = (maximo: number) => z.string().trim().max(maximo).optional();
const fecha = z.iso.date();
const dinero = z.coerce.number().min(0).max(9999999999.99);
export const codigoOrdenSchema = z.string().regex(/^OR-\d{5,}$/);
export const idSchema = z.string().regex(/^\d+$/);

export const consultarOrdenesSchema = z.object({
  buscar: z.string().trim().max(160).optional().default(''),
  estado: z.enum(['recibido', 'diagnostico', 'esperando_aprobacion', 'aprobado', 'en_reparacion', 'listo', 'entregado', 'devuelto_sin_reparar', 'cancelado']).optional(),
});

export const crearOrdenSchema = z.strictObject({
  clienteCodigo: z.string().regex(/^CL-\d{3,}$/),
  marca: z.string().trim().min(2).max(100),
  modelo: z.string().trim().min(2).max(160),
  imei: z.union([z.string().trim().regex(/^\d{14,16}$/), z.literal('')]).optional(),
  fallaReportada: z.string().trim().min(3).max(4000),
  accesorios: opcional(2000),
  verificacionPendiente: z.boolean().default(false),
  ubicacion: opcional(120),
  siguientePaso: opcional(255),
  fechaRecepcion: fecha,
  fechaPrometida: z.union([fecha, z.literal('')]).optional(),
});

export const actualizarOrdenSchema = z.strictObject({
  diagnostico: opcional(5000),
  estado: z.enum(['recibido', 'diagnostico', 'esperando_aprobacion', 'aprobado', 'en_reparacion', 'listo', 'entregado', 'devuelto_sin_reparar', 'cancelado']).optional(),
  ubicacion: opcional(120),
  siguientePaso: opcional(255),
  fechaPrometida: z.union([fecha, z.literal('')]).optional(),
}).refine((datos) => Object.keys(datos).length > 0, { message: 'Envía al menos un campo para actualizar.' });

export const crearTrabajoSchema = z.strictObject({
  tecnicoCodigo: z.union([z.string().regex(/^TEC\d{3,}$/), z.literal('')]).optional(),
  descripcion: z.string().trim().min(3).max(500),
  diagnostico: opcional(5000),
  precio: dinero.nullable().optional(),
  capital: dinero.nullable().optional(),
});

export const actualizarTrabajoSchema = z.strictObject({
  tecnicoCodigo: z.union([z.string().regex(/^TEC\d{3,}$/), z.literal('')]).optional(),
  descripcion: z.string().trim().min(3).max(500).optional(),
  diagnostico: opcional(5000),
  estado: z.enum(['pendiente', 'asignado', 'en_progreso', 'completado', 'cancelado']).optional(),
  precio: dinero.nullable().optional(),
  capital: dinero.nullable().optional(),
}).refine((datos) => Object.keys(datos).length > 0, { message: 'Envía al menos un campo para actualizar.' });

export const crearPresupuestoSchema = z.strictObject({
  notas: opcional(5000),
  items: z.array(z.strictObject({
    trabajoId: idSchema.nullable().optional(),
    descripcion: z.string().trim().min(2).max(500),
    cantidad: z.coerce.number().positive().max(99999999.99),
    precioUnitario: dinero,
  })).min(1).max(30),
});

export const responderPresupuestoSchema = z.strictObject({
  respuesta: z.enum(['pendiente', 'aprobado', 'rechazado', 'cambio_solicitado']),
  comentario: opcional(5000),
});

export const registrarPagoSchema = z.strictObject({
  tipo: z.enum(['anticipo', 'pago', 'reembolso']),
  monto: z.coerce.number().positive().max(9999999999.99),
  metodo: z.enum(['efectivo', 'qr', 'transferencia', 'tarjeta', 'otro']),
  referencia: opcional(120),
  fecha: fecha,
});

export const tipoFotoSchema = z.enum(['recepcion', 'diagnostico', 'interna', 'entrega']);
export type ConsultarOrdenesDto = z.infer<typeof consultarOrdenesSchema>;
export type CrearOrdenDto = z.infer<typeof crearOrdenSchema>;
export type ActualizarOrdenDto = z.infer<typeof actualizarOrdenSchema>;
export type CrearTrabajoDto = z.infer<typeof crearTrabajoSchema>;
export type ActualizarTrabajoDto = z.infer<typeof actualizarTrabajoSchema>;
export type CrearPresupuestoDto = z.infer<typeof crearPresupuestoSchema>;
export type ResponderPresupuestoDto = z.infer<typeof responderPresupuestoSchema>;
export type RegistrarPagoDto = z.infer<typeof registrarPagoSchema>;
