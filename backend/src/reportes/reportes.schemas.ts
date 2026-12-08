import { z } from 'zod';

export const consultaReporteSchema = z.strictObject({
  mes: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'El mes debe tener el formato AAAA-MM.'),
});

export type ConsultaReporteDto = z.infer<typeof consultaReporteSchema>;
