import { z } from 'zod';

const dineroSchema = z.number().finite().positive().multipleOf(0.01);
const telefonoSchema = z.string().trim().min(7).max(30).refine(
  (telefono) => telefono.replace(/\D/g, '').length >= 7,
  { message: 'El teléfono debe contener al menos 7 dígitos.' },
);

export const crearVentaSchema = z.strictObject({
  tipoItem: z.enum(['celular_usado', 'pantalla']),
  productoCodigo: z.string().trim().min(1).max(20),
  cantidad: z.number().int().min(1).max(999),
  precioUnitario: dineroSchema,
  cliente: z.strictObject({
    nombre: z.string().trim().min(3).max(160),
    telefono: telefonoSchema,
  }),
  pagos: z.array(z.strictObject({
    metodo: z.enum(['efectivo', 'qr', 'transferencia', 'tarjeta', 'otro']),
    monto: dineroSchema,
    referencia: z.string().trim().max(120).optional(),
  })).min(1).max(4),
  notas: z.string().trim().max(2_000).optional(),
});

export const codigoVentaSchema = z.string().regex(/^VTA-\d{5,}$/);

export type CrearVentaDto = z.infer<typeof crearVentaSchema>;
