import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, type Relation } from 'typeorm';
import { OrdenReparacion } from './orden-reparacion.entity.js';

const decimalANumero = { to: (valor: number) => valor, from: Number };

@Entity({ name: 'pagos_reparacion' })
export class PagoReparacion {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true }) id: string;
  @Column({ name: 'orden_reparacion_id', type: 'bigint', unsigned: true }) ordenId: string;
  @ManyToOne(() => OrdenReparacion, (orden) => orden.pagos) @JoinColumn({ name: 'orden_reparacion_id' }) orden: Relation<OrdenReparacion>;
  @Column({ type: 'enum', enum: ['anticipo', 'pago', 'reembolso'] }) tipo: 'anticipo' | 'pago' | 'reembolso';
  @Column({ type: 'decimal', precision: 12, scale: 2, transformer: decimalANumero }) monto: number;
  @Column({ type: 'enum', enum: ['efectivo', 'qr', 'transferencia', 'tarjeta', 'otro'] }) metodo: 'efectivo' | 'qr' | 'transferencia' | 'tarjeta' | 'otro';
  @Column({ type: 'varchar', length: 120, nullable: true }) referencia: string | null;
  @Column({ name: 'recibido_por_usuario_id', type: 'bigint', unsigned: true, nullable: true }) recibidoPorUsuarioId: string | null;
  @Column({ name: 'fecha_pago', type: 'datetime', precision: 3 }) fechaPago: Date;
}
