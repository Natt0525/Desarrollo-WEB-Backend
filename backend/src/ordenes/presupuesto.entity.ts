import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, OneToOne, PrimaryGeneratedColumn, type Relation } from 'typeorm';
import { OrdenReparacion } from '../ganancias/orden-reparacion.entity.js';
import { TrabajoReparacion } from '../ganancias/trabajo-reparacion.entity.js';

const decimalANumero = { to: (valor: number) => valor, from: Number };

@Entity({ name: 'presupuestos' })
export class Presupuesto {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true }) id: string;
  @Column({ name: 'orden_reparacion_id', type: 'bigint', unsigned: true }) ordenId: string;
  @ManyToOne(() => OrdenReparacion) @JoinColumn({ name: 'orden_reparacion_id' }) orden: Relation<OrdenReparacion>;
  @Column({ name: 'numero_version', type: 'smallint', unsigned: true }) version: number;
  @Column({ name: 'monto_total', type: 'decimal', precision: 12, scale: 2, transformer: decimalANumero }) montoTotal: number;
  @Column({ type: 'text', nullable: true }) notas: string | null;
  @Column({ name: 'creado_por_usuario_id', type: 'bigint', unsigned: true }) creadoPorUsuarioId: string;
  @OneToMany(() => ItemPresupuesto, (item) => item.presupuesto) items: Relation<ItemPresupuesto[]>;
  @OneToOne(() => RespuestaPresupuesto, (respuesta) => respuesta.presupuesto) respuesta: Relation<RespuestaPresupuesto | null>;
  @CreateDateColumn({ name: 'fecha_registro', type: 'datetime', precision: 3 }) fechaRegistro: Date;
}

@Entity({ name: 'items_presupuesto' })
export class ItemPresupuesto {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true }) id: string;
  @Column({ name: 'presupuesto_id', type: 'bigint', unsigned: true }) presupuestoId: string;
  @ManyToOne(() => Presupuesto, (presupuesto) => presupuesto.items, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'presupuesto_id' }) presupuesto: Relation<Presupuesto>;
  @Column({ name: 'trabajo_reparacion_id', type: 'bigint', unsigned: true, nullable: true }) trabajoId: string | null;
  @ManyToOne(() => TrabajoReparacion, { nullable: true, onDelete: 'SET NULL' }) @JoinColumn({ name: 'trabajo_reparacion_id' }) trabajo: Relation<TrabajoReparacion | null>;
  @Column({ type: 'varchar', length: 500 }) descripcion: string;
  @Column({ type: 'decimal', precision: 10, scale: 2, transformer: decimalANumero }) cantidad: number;
  @Column({ name: 'precio_unitario', type: 'decimal', precision: 12, scale: 2, transformer: decimalANumero }) precioUnitario: number;
}

@Entity({ name: 'respuestas_presupuesto' })
export class RespuestaPresupuesto {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true }) id: string;
  @Column({ name: 'presupuesto_id', type: 'bigint', unsigned: true }) presupuestoId: string;
  @OneToOne(() => Presupuesto, (presupuesto) => presupuesto.respuesta) @JoinColumn({ name: 'presupuesto_id' }) presupuesto: Relation<Presupuesto>;
  @Column({ type: 'enum', enum: ['pendiente', 'aprobado', 'rechazado', 'cambio_solicitado'] }) respuesta: 'pendiente' | 'aprobado' | 'rechazado' | 'cambio_solicitado';
  @Column({ type: 'text', nullable: true }) comentario: string | null;
  @Column({ name: 'fecha_respuesta', type: 'datetime', precision: 3 }) fechaRespuesta: Date;
}
