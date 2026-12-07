import type { TrabajoDiario } from './modelo'

export const trabajosIniciales: TrabajoDiario[] = [
  { id: 'TR-001', fecha: '2026-11-20', tecnicoCodigo: 'TEC001', clienteId: 'CL-001', trabajo: 'Cambio de pantalla', cobrado: 180, capital: 100 },
  { id: 'TR-002', fecha: '2026-11-20', tecnicoCodigo: 'TEC002', clienteId: 'CL-002', trabajo: 'Cambio de pin V8', cobrado: 70, capital: 5 },
  { id: 'TR-003', fecha: '2026-11-20', tecnicoCodigo: 'TEC003', clienteId: 'CL-003', trabajo: 'Cambio de glass', cobrado: 200, capital: 12 },
  { id: 'TR-004', fecha: '2026-11-21', tecnicoCodigo: 'TEC001', clienteId: 'CL-001', trabajo: 'Cambio de batería', cobrado: 250, capital: 100 },
  { id: 'TR-005', fecha: '2026-11-21', tecnicoCodigo: 'TEC002', clienteId: 'CL-002', trabajo: 'Limpieza de pin', cobrado: 120, capital: 20 },
  { id: 'TR-006', fecha: '2026-11-23', tecnicoCodigo: 'TEC003', clienteId: 'CL-003', trabajo: 'Cambio de módulo', cobrado: 300, capital: 80 },
]
