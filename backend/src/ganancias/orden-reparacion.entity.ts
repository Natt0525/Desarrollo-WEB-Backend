import { Column, CreateDateColumn, DeleteDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn, type Relation } from 'typeorm';
import { Cliente } from '../clientes/cliente.entity.js';
import { PagoReparacion } from './pago-reparacion.entity.js';
import { TrabajoReparacion } from './trabajo-reparacion.entity.js';

export type EstadoOrden = 'recibido' | 'diagnostico' | 'esperando_aprobacion' | 'aprobado' | 'en_reparacion' | 'listo' | 'entregado' | 'devuelto_sin_reparar' | 'cancelado';

@Entity({ name: 'ordenes_reparacion' })
export class OrdenReparacion {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true }) id: string;
  @Column({ type: 'varchar', length: 20, unique: true }) codigo: string;
  @Column({ name: 'cliente_id', type: 'bigint', unsigned: true }) clienteId: string;
  @ManyToOne(() => Cliente) @JoinColumn({ name: 'cliente_id' }) cliente: Relation<Cliente>;
  @Column({ type: 'varchar', length: 100 }) marca: string;
  @Column({ type: 'varchar', length: 160 }) modelo: string;
  @Column({ type: 'varchar', length: 20, nullable: true }) imei: string | null;
  @Column({ name: 'falla_reportada', type: 'text' }) fallaReportada: string;
  @Column({ name: 'accesorios_entregados', type: 'text', nullable: true }) accesorios: string | null;
  @Column({ name: 'verificacion_pendiente', type: 'boolean', default: false }) verificacionPendiente: boolean;
  @Column({ type: 'text', nullable: true }) diagnostico: string | null;
  @Column({ type: 'enum', enum: ['recibido', 'diagnostico', 'esperando_aprobacion', 'aprobado', 'en_reparacion', 'listo', 'entregado', 'devuelto_sin_reparar', 'cancelado'] }) estado: EstadoOrden;
  @Column({ name: 'ubicacion_equipo', type: 'varchar', length: 120, nullable: true }) ubicacion: string | null;
  @Column({ name: 'siguiente_paso', type: 'varchar', length: 255, nullable: true }) siguientePaso: string | null;
  @Column({ name: 'fecha_recepcion', type: 'datetime', precision: 3 }) fechaRecepcion: Date;
  @Column({ name: 'fecha_prometida', type: 'datetime', precision: 3, nullable: true }) fechaPrometida: Date | null;
  @Column({ name: 'fecha_cierre', type: 'datetime', precision: 3, nullable: true }) fechaCierre: Date | null;
  @Column({ name: 'creado_por_usuario_id', type: 'bigint', unsigned: true, nullable: true }) creadoPorUsuarioId: string | null;
  @OneToMany(() => TrabajoReparacion, (trabajo) => trabajo.orden) trabajos: Relation<TrabajoReparacion[]>;
  @OneToMany(() => PagoReparacion, (pago) => pago.orden) pagos: Relation<PagoReparacion[]>;
  @CreateDateColumn({ name: 'fecha_registro', type: 'datetime', precision: 3 }) fechaRegistro: Date;
  @UpdateDateColumn({ name: 'fecha_actualizacion', type: 'datetime', precision: 3 }) fechaActualizacion: Date;
  @DeleteDateColumn({ name: 'fecha_baja', type: 'datetime', precision: 3 }) fechaBaja: Date | null;
}
